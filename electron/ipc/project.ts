import { existsSync, readFileSync } from "node:fs";
import { cp, lstat, mkdir, readdir, readFile, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import type { WebContents } from "electron";
import { handle } from "../lib/ipc.js";
import { assertString, normalizePath, resolveModulePath } from "../lib/paths.js";
import { run } from "../lib/process.js";

export type PackageManager = "npm" | "yarn" | "pnpm" | "bun";

export function detectPackageManager(dir: string): PackageManager | undefined {
	if (existsSync(path.join(dir, "pnpm-lock.yaml"))) return "pnpm";
	if (existsSync(path.join(dir, "yarn.lock"))) return "yarn";
	if (existsSync(path.join(dir, "bun.lockb")) || existsSync(path.join(dir, "bun.lock"))) return "bun";
	if (existsSync(path.join(dir, "package-lock.json"))) return "npm";
	return undefined;
}

function readJson(file: string): Record<string, unknown> | null {
	try {
		return JSON.parse(readFileSync(file, "utf-8"));
	} catch {
		return null;
	}
}

// ─── Tech detection ──────────────────────────────────────────────────────────

/** Detects the technologies used in a single folder (non-recursive). */
export function detectTech(entries: string[], pkg: Record<string, unknown> | null): string[] {
	const has = (name: string) => entries.includes(name);
	const hasExt = (ext: string) => entries.some((e) => e.toLowerCase().endsWith(ext));
	const techs = new Set<string>();

	if (pkg) {
		const deps = {
			...((pkg.dependencies as Record<string, string>) ?? {}),
			...((pkg.devDependencies as Record<string, string>) ?? {})
		};
		const dep = (name: string) => name in deps;
		if (dep("expo") || dep("react-native")) techs.add("React Native / Expo");
		else if (dep("next")) techs.add("Next.js");
		else if (dep("react")) techs.add("React");
		if (dep("vue") || dep("nuxt")) techs.add("Vue");
		if (dep("svelte") || dep("@sveltejs/kit")) techs.add("Svelte");
		if (dep("@angular/core")) techs.add("Angular");
		if (dep("electron")) techs.add("Electron");
		if (dep("express") || dep("fastify") || dep("@nestjs/core") || dep("hono") || dep("koa")) techs.add("Node.js");
		if (dep("typescript") || has("tsconfig.json")) techs.add("TypeScript");
		if (dep("tailwindcss")) techs.add("Tailwind CSS");
		if (techs.size === 0) techs.add("Node.js");
	}
	if (has("angular.json")) techs.add("Angular");
	if (has("requirements.txt") || has("pyproject.toml") || has("setup.py") || has("Pipfile")) techs.add("Python");
	if (has("manage.py")) techs.add("Django");
	if (has("go.mod")) techs.add("Go");
	if (has("Cargo.toml")) techs.add("Rust");
	if (has("pubspec.yaml")) techs.add("Flutter");
	if (hasExt(".csproj") || hasExt(".sln") || hasExt(".fsproj")) techs.add(".NET");
	if (has("pom.xml") || has("build.gradle") || has("build.gradle.kts")) techs.add("Java / Kotlin");
	if (has("composer.json")) techs.add("PHP");
	if (has("Gemfile")) techs.add("Ruby");
	if (has("Package.swift")) techs.add("Swift");
	if (has("Dockerfile") || has("docker-compose.yml") || has("docker-compose.yaml") || has("compose.yaml")) techs.add("Docker");
	return [...techs];
}

const PRIMARY_LANGUAGE: Array<[string, string]> = [
	["TypeScript", "TypeScript"],
	["Go", "Go"],
	["Rust", "Rust"],
	["Python", "Python"],
	["Flutter", "Dart"],
	[".NET", "C#"],
	["Java / Kotlin", "Java / Kotlin"],
	["PHP", "PHP"],
	["Ruby", "Ruby"],
	["Swift", "Swift"]
];

async function detectModules(projectPath: string) {
	const root = normalizePath(projectPath);
	if (!existsSync(root)) return [];
	const modules: Array<{ name: string; path: string; techStack: string[]; confidence: number }> = [];
	const rootEntries = await readdir(root, { withFileTypes: true });

	for (const dir of rootEntries) {
		if (!dir.isDirectory() || dir.name.startsWith(".") || IGNORED_DIRS.has(dir.name)) continue;
		const dirPath = path.join(root, dir.name);
		try {
			const names = (await readdir(dirPath)).map(String);
			const pkg = names.includes("package.json") ? readJson(path.join(dirPath, "package.json")) : null;
			const techStack = detectTech(names, pkg);
			if (techStack.length > 0) {
				modules.push({ name: dir.name, path: dir.name, techStack, confidence: Math.min(0.4 + techStack.length * 0.2, 1) });
			}
		} catch {
			// unreadable folder
		}
	}

	if (modules.length === 0) {
		const names = rootEntries.map((e) => e.name);
		const pkg = names.includes("package.json") ? readJson(path.join(root, "package.json")) : null;
		const techStack = detectTech(names, pkg);
		if (techStack.length > 0) modules.push({ name: "root", path: ".", techStack, confidence: 0.8 });
	}
	return modules;
}

// ─── Details ─────────────────────────────────────────────────────────────────

const README_MAX = 64 * 1024;

async function getDetails(projectPath: string) {
	const root = normalizePath(projectPath);
	if (!existsSync(root)) return null;
	const details: Record<string, unknown> = { name: path.basename(root) };

	const pkg = readJson(path.join(root, "package.json"));
	if (pkg) {
		const author = pkg.author as string | { name?: string } | undefined;
		const repository = pkg.repository as string | { url?: string } | undefined;
		Object.assign(details, {
			name: (pkg.name as string) || details.name,
			description: (pkg.description as string) || "",
			version: (pkg.version as string) || "",
			author: typeof author === "string" ? author : author?.name || "",
			license: (pkg.license as string) || "",
			repository: typeof repository === "string" ? repository : repository?.url || "",
			homepage: (pkg.homepage as string) || "",
			scripts: Object.keys((pkg.scripts as Record<string, string>) ?? {})
		});
	}
	details.packageManager = detectPackageManager(root);

	try {
		const readmeName = (await readdir(root)).find((f) => /^readme(\.(md|markdown|txt|rst))?$/i.test(f));
		if (readmeName) {
			const content = await readFile(path.join(root, readmeName), "utf-8");
			details.readme = content.slice(0, README_MAX);
			details.readmeTruncated = content.length > README_MAX;
		}
	} catch {
		// no readme
	}
	return details;
}

// ─── Stats (async, bounded, cached) ──────────────────────────────────────────

const IGNORED_DIRS = new Set(["node_modules", ".git", "dist", "build", "out", ".next", ".nuxt", ".cache", ".turbo", ".vscode", ".idea", "target", "vendor", ".venv", "venv", "__pycache__", "Pods", ".gradle", "release"]);
const MAX_ENTRIES = 150_000;
const TIME_BUDGET_MS = 8_000;
const STATS_TTL_MS = 60_000;

interface Stats {
	size: number;
	fileCount: number;
	folderCount: number;
	created: number;
	modified: number;
	language?: string;
	partial?: boolean;
}

const statsCache = new Map<string, { at: number; value: Promise<Stats> }>();

async function computeStats(root: string): Promise<Stats> {
	const stats: Stats = { size: 0, fileCount: 0, folderCount: 0, created: 0, modified: 0 };
	const started = Date.now();
	const queue: string[] = [root];
	let visited = 0;

	while (queue.length > 0) {
		if (visited > MAX_ENTRIES || Date.now() - started > TIME_BUDGET_MS) {
			stats.partial = true;
			break;
		}
		const dir = queue.pop()!;
		let entries;
		try {
			entries = await readdir(dir, { withFileTypes: true });
		} catch {
			continue;
		}
		for (const entry of entries) {
			visited++;
			if (entry.isSymbolicLink()) continue; // never follow links (avoids cycles)
			const full = path.join(dir, entry.name);
			if (entry.isDirectory()) {
				if (IGNORED_DIRS.has(entry.name)) continue;
				stats.folderCount++;
				queue.push(full);
			} else if (entry.isFile()) {
				try {
					const info = await lstat(full);
					stats.fileCount++;
					stats.size += info.size;
					const created = info.birthtimeMs || info.ctimeMs;
					if (created && (!stats.created || created < stats.created)) stats.created = created;
					if (info.mtimeMs > stats.modified) stats.modified = info.mtimeMs;
				} catch {
					// unreadable file
				}
			}
		}
	}

	const names = (await readdir(root).catch(() => [] as string[])).map(String);
	const techs = detectTech(names, readJson(path.join(root, "package.json")));
	stats.language = PRIMARY_LANGUAGE.find(([tech]) => techs.includes(tech))?.[1] ?? (names.includes("package.json") ? "JavaScript" : undefined);
	return stats;
}

function getStats(projectPath: string): Promise<Stats | null> {
	const root = normalizePath(projectPath);
	if (!existsSync(root)) return Promise.resolve(null);
	const cached = statsCache.get(root);
	if (cached && Date.now() - cached.at < STATS_TTL_MS) return cached.value;
	const value = computeStats(root);
	statsCache.set(root, { at: Date.now(), value });
	value.catch(() => statsCache.delete(root));
	return value;
}

// ─── node_modules / install ──────────────────────────────────────────────────

function checkNodeModules(projectPath: string, modulePaths?: unknown) {
	const root = normalizePath(projectPath);
	const result = {
		root: { hasNodeModules: existsSync(path.join(root, "node_modules")), hasPackageJson: existsSync(path.join(root, "package.json")) },
		modules: [] as Array<{ name: string; path: string; hasNodeModules: boolean; hasPackageJson: boolean }>
	};
	if (!Array.isArray(modulePaths)) return result;
	for (const modulePath of modulePaths) {
		if (typeof modulePath !== "string" || modulePath === "." || !modulePath.trim()) continue;
		try {
			const full = resolveModulePath(root, modulePath);
			if (!existsSync(full)) continue;
			result.modules.push({
				name: path.basename(full),
				path: modulePath,
				hasNodeModules: existsSync(path.join(full, "node_modules")),
				hasPackageJson: existsSync(path.join(full, "package.json"))
			});
		} catch {
			// invalid module path
		}
	}
	return result;
}

async function installPackages(sender: WebContents, projectPath: string, packageManager: PackageManager, modulePath?: string) {
	const root = normalizePath(projectPath);
	const installPath = resolveModulePath(root, modulePath);
	if (!existsSync(path.join(installPath, "package.json"))) {
		return { success: false, error: `package.json not found in ${installPath}` };
	}
	const send = (line: string) => {
		if (!sender.isDestroyed()) sender.send("project:installPackages:output", line);
	};
	try {
		const result = await run(packageManager, ["install"], {
			cwd: installPath,
			timeoutMs: 15 * 60_000,
			onOutput: send
		});
		if (result.code === 0) return { success: true };
		const tail = (result.stderr || result.stdout).trim().split("\n").slice(-12).join("\n");
		return { success: false, error: `${packageManager} install exited with code ${result.code}\n\n${tail}` };
	} catch (error) {
		const message = (error as NodeJS.ErrnoException).code === "ENOENT" ? `${packageManager} is not installed or not on PATH` : (error as Error).message;
		return { success: false, error: message };
	}
}

// ─── Move ────────────────────────────────────────────────────────────────────

type MovePhase = "preparing" | "moving" | "cleaning" | "complete" | "error";

async function countFiles(dir: string, exclude: (name: string) => boolean): Promise<number> {
	let count = 0;
	const stack = [dir];
	while (stack.length) {
		const current = stack.pop()!;
		for (const entry of await readdir(current, { withFileTypes: true })) {
			if (exclude(entry.name) && entry.isDirectory()) continue;
			if (entry.isDirectory()) stack.push(path.join(current, entry.name));
			else count++;
		}
	}
	return count;
}

async function moveFolder(sender: WebContents, sourcePath: string, destinationDir: string, excludeNodeModules: boolean, deleteSource: boolean) {
	const send = (phase: MovePhase, data: Record<string, unknown> = {}) => {
		if (!sender.isDestroyed()) sender.send("project:moveFolder:progress", { phase, ...data });
	};
	try {
		const source = normalizePath(sourcePath);
		const destRoot = normalizePath(destinationDir);
		if (!existsSync(source)) return { success: false, error: "Source path does not exist" };
		const target = path.join(destRoot, path.basename(source));
		if (existsSync(target)) return { success: false, error: "Destination folder already exists" };
		const rel = path.relative(source, destRoot);
		if (!rel.startsWith("..") && !path.isAbsolute(rel)) {
			return { success: false, error: "Cannot move a folder into itself" };
		}
		await mkdir(destRoot, { recursive: true });
		send("preparing");

		// Fast path: plain rename (same volume, nothing excluded, source removed).
		if (deleteSource && !excludeNodeModules) {
			try {
				await rename(source, target);
				send("complete");
				return { success: true, newPath: target };
			} catch (error) {
				if ((error as NodeJS.ErrnoException).code !== "EXDEV") {
					return { success: false, error: `Move failed: ${(error as Error).message}` };
				}
				// Different volume → fall through to copy + delete.
			}
		}

		const isExcluded = (name: string) => excludeNodeModules && name === "node_modules";
		const totalFiles = await countFiles(source, isExcluded);
		let filesProcessed = 0;
		send("moving", { filesProcessed, totalFiles });

		try {
			await cp(source, target, {
				recursive: true,
				errorOnExist: true,
				force: false,
				preserveTimestamps: true,
				verbatimSymlinks: true,
				filter: async (src) => {
					if (isExcluded(path.basename(src))) {
						const info = await lstat(src);
						if (info.isDirectory()) return false;
					}
					const info = await lstat(src);
					if (!info.isDirectory()) {
						filesProcessed++;
						if (filesProcessed % 25 === 0 || filesProcessed === totalFiles) {
							send("moving", { filesProcessed, totalFiles, currentFile: path.relative(source, src) });
						}
					}
					return true;
				}
			});
		} catch (error) {
			await rm(target, { recursive: true, force: true }).catch(() => undefined);
			throw error;
		}

		// Verify before deleting anything.
		const copied = await countFiles(target, () => false);
		if (copied < totalFiles) {
			throw new Error(`Copy verification failed (${copied}/${totalFiles} files). The source was left untouched.`);
		}

		if (deleteSource) {
			send("cleaning");
			await rm(source, { recursive: true, force: true });
		}
		send("complete");
		return { success: true, newPath: target };
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		send("error", { error: message });
		return { success: false, error: message };
	}
}

export async function pathExists(p: string) {
	try {
		await stat(normalizePath(p));
		return true;
	} catch {
		return false;
	}
}

export function registerProjectIpc() {
	handle("detect:modules", (_e, p) => detectModules(assertString(p, "path")).catch(() => []));
	handle("project:getDetails", (_e, p) => getDetails(assertString(p, "path")).catch(() => null));
	handle("project:getStats", (_e, p) => getStats(assertString(p, "path")).catch(() => null));
	handle("project:checkNodeModules", (_e, p, modules) => checkNodeModules(assertString(p, "path"), modules));
	handle("project:installPackages", (e, p, pm, modulePath) => {
		if (pm !== "npm" && pm !== "yarn" && pm !== "pnpm" && pm !== "bun") throw new Error("Unsupported package manager");
		return installPackages(e.sender, assertString(p, "path"), pm, typeof modulePath === "string" ? modulePath : undefined);
	});
	handle("project:moveFolder", (e, source, dest, exclude, del) =>
		moveFolder(e.sender, assertString(source, "source"), assertString(dest, "destination"), exclude === true, del === true)
	);
	handle("project:exists", (_e, paths) => {
		if (!Array.isArray(paths)) return {};
		return Promise.all(paths.filter((p): p is string => typeof p === "string").map(async (p) => [p, await pathExists(p)] as const)).then(Object.fromEntries);
	});
}
