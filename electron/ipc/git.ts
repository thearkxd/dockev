import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { handle } from "../lib/ipc.js";
import { normalizePath, assertString } from "../lib/paths.js";
import { run } from "../lib/process.js";

export type FileStatus = "modified" | "added" | "deleted" | "renamed" | "untracked" | "conflicted";

export interface GitFile {
	name: string;
	status: FileStatus;
	staged: boolean;
}

export interface GitSummary {
	branch: string;
	detached: boolean;
	ahead: number;
	behind: number;
	changes: number;
}

export interface GitStatus extends GitSummary {
	lastCommit: string;
	lastCommitTime: string;
	hasCommits: boolean;
	pendingChanges: number;
	files: GitFile[];
}

async function git(cwd: string, args: string[], timeoutMs = 15_000) {
	return run("git", args, { cwd, timeoutMs, env: { ...process.env, GIT_OPTIONAL_LOCKS: "0", LC_ALL: "C" } });
}

export type RepoState = "repo" | "none" | "unsafe";

/** Distinguishes "not a repo" from git refusing a repo it considers unsafe (owned by another user). */
async function diagnose(projectPath: string): Promise<RepoState> {
	const cwd = normalizePath(projectPath);
	try {
		const result = await git(cwd, ["rev-parse", "--is-inside-work-tree"], 5_000);
		if (result.code === 0 && result.stdout.trim() === "true") return "repo";
		return /dubious ownership/i.test(result.stderr) ? "unsafe" : "none";
	} catch {
		return "none";
	}
}

/** Adds the folder to git's global safe.directory list (only on explicit user request). */
async function trustDirectory(projectPath: string): Promise<boolean> {
	const cwd = normalizePath(projectPath);
	const result = await git(cwd, ["config", "--global", "--add", "safe.directory", cwd.replace(/\\/g, "/")], 5_000);
	if (result.code !== 0) throw new Error(result.stderr.trim() || "git config failed");
	return (await diagnose(cwd)) === "repo";
}

async function isRepo(cwd: string): Promise<boolean> {
	try {
		const result = await git(cwd, ["rev-parse", "--is-inside-work-tree"], 5_000);
		return result.code === 0 && result.stdout.trim() === "true";
	} catch {
		return false;
	}
}

function parseBranchHeader(header: string): Pick<GitSummary, "branch" | "detached" | "ahead" | "behind"> {
	// Examples:
	// ## main...origin/main [ahead 1, behind 2]
	// ## No commits yet on main
	// ## HEAD (no branch)
	const line = header.replace(/^## /, "");
	if (line.startsWith("HEAD (no branch)")) {
		return { branch: "HEAD", detached: true, ahead: 0, behind: 0 };
	}
	const noCommits = line.match(/^(?:No commits yet|Initial commit) on (.+)$/);
	if (noCommits) return { branch: noCommits[1], detached: false, ahead: 0, behind: 0 };
	const branch = line.split("...")[0].split(" ")[0];
	const ahead = Number(line.match(/ahead (\d+)/)?.[1] ?? 0);
	const behind = Number(line.match(/behind (\d+)/)?.[1] ?? 0);
	return { branch, detached: false, ahead, behind };
}

function mapStatus(x: string, y: string): FileStatus {
	if (x === "?" && y === "?") return "untracked";
	if (x === "U" || y === "U" || (x === "A" && y === "A") || (x === "D" && y === "D")) return "conflicted";
	if (x === "R" || y === "R" || x === "C") return "renamed";
	if (x === "A") return "added";
	if (x === "D" || y === "D") return "deleted";
	return "modified";
}

/** Parses `git status --porcelain=v1 -b -z`. */
export function parsePorcelain(output: string): { header: string; files: GitFile[] } {
	const entries = output.split("\0");
	let header = "";
	const files: GitFile[] = [];
	for (let i = 0; i < entries.length; i++) {
		const entry = entries[i];
		if (!entry) continue;
		if (entry.startsWith("## ")) {
			header = entry;
			continue;
		}
		const x = entry[0];
		const y = entry[1];
		const name = entry.slice(3);
		const status = mapStatus(x, y);
		// Renames/copies are followed by the original path as a separate entry.
		if (x === "R" || x === "C") i++;
		files.push({ name, status, staged: x !== " " && x !== "?" });
	}
	return { header, files };
}

async function readStatus(cwd: string) {
	const result = await git(cwd, ["status", "--porcelain=v1", "-b", "-z", "--untracked-files=all"]);
	if (result.code !== 0) return null;
	const { header, files } = parsePorcelain(result.stdout);
	return { ...parseBranchHeader(header), files };
}

export async function getSummary(projectPath: string): Promise<GitSummary | null> {
	const cwd = normalizePath(projectPath);
	if (!(await isRepo(cwd))) return null;
	const status = await readStatus(cwd);
	if (!status) return null;
	const { files, ...branch } = status;
	return { ...branch, changes: files.length };
}

export async function getStatus(projectPath: string): Promise<GitStatus | null> {
	const cwd = normalizePath(projectPath);
	if (!(await isRepo(cwd))) return null;
	const [status, log] = await Promise.all([
		readStatus(cwd),
		git(cwd, ["log", "-1", "--format=%s%x00%ar"]).catch(() => null)
	]);
	if (!status) return null;
	const hasCommits = !!log && log.code === 0 && log.stdout.trim() !== "";
	const [subject = "", time = ""] = hasCommits ? log!.stdout.trim().split("\0") : [];
	return {
		branch: status.branch,
		detached: status.detached,
		ahead: status.ahead,
		behind: status.behind,
		changes: status.files.length,
		pendingChanges: status.files.length,
		files: status.files,
		hasCommits,
		lastCommit: hasCommits ? subject : "No commits yet",
		lastCommitTime: time
	};
}

const MAX_UNTRACKED_PREVIEW = 200 * 1024;

async function untrackedDiff(cwd: string, file: string): Promise<string> {
	const full = path.resolve(cwd, file);
	const rel = path.relative(cwd, full);
	if (rel.startsWith("..") || path.isAbsolute(rel)) throw new Error("Invalid file path");
	const info = await stat(full);
	if (info.size > MAX_UNTRACKED_PREVIEW) return `new file: ${file}\n(${Math.round(info.size / 1024)} KB — too large to preview)`;
	const content = await readFile(full, "utf-8");
	if (content.includes("\0")) return `new file: ${file}\n(binary file)`;
	const lines = content.split("\n");
	return [`diff --git a/${file} b/${file}`, "new file", "--- /dev/null", `+++ b/${file}`, `@@ -0,0 +1,${lines.length} @@`, ...lines.map((l) => `+${l}`)].join("\n");
}

/** Diff of staged + unstaged changes (vs HEAD). Untracked files are shown as new files. */
export async function getDiff(projectPath: string, filePath?: string): Promise<string | null> {
	const cwd = normalizePath(projectPath);
	if (!(await isRepo(cwd))) return null;

	const head = await git(cwd, ["rev-parse", "--verify", "HEAD"], 5_000);
	const hasHead = head.code === 0;

	if (filePath) {
		const file = assertString(filePath, "file path");
		const status = await git(cwd, ["status", "--porcelain=v1", "-z", "--", file]);
		if (status.stdout.startsWith("??")) return untrackedDiff(cwd, file);
		const args = hasHead ? ["diff", "HEAD", "--", file] : ["diff", "--cached", "--", file];
		const result = await git(cwd, args);
		return result.code === 0 ? result.stdout || null : null;
	}

	const result = await git(cwd, hasHead ? ["diff", "HEAD"] : ["diff", "--cached"]);
	return result.code === 0 ? result.stdout || null : null;
}

export async function getRemoteUrl(projectPath: string): Promise<string | null> {
	const cwd = normalizePath(projectPath);
	try {
		const result = await git(cwd, ["remote", "get-url", "origin"], 5_000);
		return result.code === 0 && result.stdout.trim() ? result.stdout.trim() : null;
	} catch {
		return null;
	}
}

export function registerGitIpc() {
	handle("git:getSummary", (_e, p) => getSummary(assertString(p, "path")).catch(() => null));
	handle("git:getStatus", (_e, p) => getStatus(assertString(p, "path")).catch(() => null));
	handle("git:getDiff", (_e, p, f) =>
		getDiff(assertString(p, "path"), typeof f === "string" ? f : undefined).catch((error: Error) => `Error loading diff: ${error.message}`)
	);
	handle("git:getRemoteUrl", (_e, p) => getRemoteUrl(assertString(p, "path")));
	handle("git:diagnose", (_e, p) => diagnose(assertString(p, "path")));
	handle("git:trustDirectory", (_e, p) => trustDirectory(assertString(p, "path")));
}
