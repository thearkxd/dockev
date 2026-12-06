import { existsSync } from "node:fs";
import path from "node:path";
import { handle } from "../lib/ipc.js";
import { normalizePath, assertString } from "../lib/paths.js";
import { appleScriptString, findExecutable, launchDetached, sanitizeEnv, shellQuote } from "../lib/process.js";
import { detectPackageManager, type PackageManager } from "./project.js";

const isWindows = process.platform === "win32";
const isMac = process.platform === "darwin";

interface KnownIde {
	name: string;
	commands: string[];
	/** Extra absolute install locations on Windows (relative to ProgramFiles / LOCALAPPDATA). */
	windowsPaths?: string[];
	/** macOS app name for `open -a` when the CLI shim is not installed. */
	macApp?: string;
	/** Runs inside a terminal instead of opening its own window. */
	terminal?: boolean;
}

const jetbrains = (folder: string, exe: string) => [
	path.join(process.env.LOCALAPPDATA || "", "Programs", folder, "bin", exe),
	path.join(process.env.ProgramFiles || "", "JetBrains", folder, "bin", exe)
];

export const KNOWN_IDES: Record<string, KnownIde> = {
	vscode: { name: "VS Code", commands: ["code"], macApp: "Visual Studio Code" },
	cursor: { name: "Cursor", commands: ["cursor"], macApp: "Cursor" },
	windsurf: { name: "Windsurf", commands: ["windsurf"], macApp: "Windsurf" },
	zed: { name: "Zed", commands: ["zed"], macApp: "Zed" },
	webstorm: { name: "WebStorm", commands: ["webstorm", "webstorm64"], windowsPaths: jetbrains("WebStorm", "webstorm64.exe"), macApp: "WebStorm" },
	idea: { name: "IntelliJ IDEA", commands: ["idea", "idea64"], windowsPaths: jetbrains("IntelliJ IDEA", "idea64.exe"), macApp: "IntelliJ IDEA" },
	pycharm: { name: "PyCharm", commands: ["pycharm", "pycharm64"], windowsPaths: jetbrains("PyCharm", "pycharm64.exe"), macApp: "PyCharm" },
	phpstorm: { name: "PhpStorm", commands: ["phpstorm", "phpstorm64"], windowsPaths: jetbrains("PhpStorm", "phpstorm64.exe"), macApp: "PhpStorm" },
	rider: { name: "Rider", commands: ["rider", "rider64"], windowsPaths: jetbrains("Rider", "rider64.exe"), macApp: "Rider" },
	goland: { name: "GoLand", commands: ["goland", "goland64"], windowsPaths: jetbrains("GoLand", "goland64.exe"), macApp: "GoLand" },
	clion: { name: "CLion", commands: ["clion", "clion64"], windowsPaths: jetbrains("CLion", "clion64.exe"), macApp: "CLion" },
	rubymine: { name: "RubyMine", commands: ["rubymine", "rubymine64"], windowsPaths: jetbrains("RubyMine", "rubymine64.exe"), macApp: "RubyMine" },
	"android-studio": {
		name: "Android Studio",
		commands: ["studio", "studio64"],
		windowsPaths: [path.join(process.env.ProgramFiles || "", "Android", "Android Studio", "bin", "studio64.exe")],
		macApp: "Android Studio"
	},
	sublime: {
		name: "Sublime Text",
		commands: ["subl"],
		windowsPaths: [path.join(process.env.ProgramFiles || "", "Sublime Text", "subl.exe")],
		macApp: "Sublime Text"
	},
	nvim: { name: "Neovim", commands: ["nvim"], terminal: true },
	vim: { name: "Vim", commands: ["vim"], terminal: true }
};

const TERMINAL_EDITORS = new Set(["nvim", "vim", "vi", "hx", "helix", "nano", "micro", "emacs"]);

async function macAppExists(app: string) {
	return existsSync(`/Applications/${app}.app`) || existsSync(path.join(process.env.HOME || "", "Applications", `${app}.app`));
}

/** Splits a user-provided IDE command into executable + extra args ("code-insiders --new-window"). */
function splitCommand(command: string): { exe: string; args: string[] } {
	const trimmed = command.trim();
	if (existsSync(trimmed)) return { exe: trimmed, args: [] };
	const quoted = trimmed.match(/^"([^"]+)"\s*(.*)$/);
	if (quoted) return { exe: quoted[1], args: quoted[2] ? quoted[2].split(/\s+/) : [] };
	const [exe, ...args] = trimmed.split(/\s+/);
	return { exe, args };
}

// ─── Terminal ────────────────────────────────────────────────────────────────

const LINUX_TERMINALS: Array<{ cmd: string; exec: (shellCmd: string) => string[] }> = [
	{ cmd: "x-terminal-emulator", exec: (c) => ["-e", "bash", "-lc", c] },
	{ cmd: "gnome-terminal", exec: (c) => ["--", "bash", "-lc", c] },
	{ cmd: "konsole", exec: (c) => ["-e", "bash", "-lc", c] },
	{ cmd: "xfce4-terminal", exec: (c) => ["-x", "bash", "-lc", c] },
	{ cmd: "kitty", exec: (c) => ["bash", "-lc", c] },
	{ cmd: "alacritty", exec: (c) => ["-e", "bash", "-lc", c] },
	{ cmd: "wezterm", exec: (c) => ["start", "--", "bash", "-lc", c] },
	{ cmd: "xterm", exec: (c) => ["-e", "bash", "-lc", c] }
];

/**
 * Opens a terminal window in `cwd`, optionally running `command` (a shell command line the user configured).
 */
export async function openTerminal(cwd: string, command?: string, env: Record<string, string> = {}, title = "Dockev"): Promise<void> {
	if (!existsSync(cwd)) throw new Error(`Folder does not exist: ${cwd}`);
	const fullEnv = { ...process.env, ...env };

	if (isWindows) {
		if (/["%]/.test(cwd)) throw new Error("Unsupported characters in path");
		const safeTitle = title.replace(/["%&|<>^]/g, "");
		// `start` opens a new console window. The path is quoted; the command is the user's own shell command.
		// `/s /k "<cmd>"` keeps quotes inside the user's command intact.
		const inner = command ? `cmd.exe /s /k "${command}"` : "powershell.exe -NoExit";
		await launchDetached("cmd.exe", [`/d /c start "${safeTitle}" /D "${cwd}" ${inner}`], {
			cwd,
			env: fullEnv,
			verbatim: true,
			resolveShims: false
		});
		return;
	}

	const exports = Object.entries(env)
		.map(([k, v]) => `export ${k}=${shellQuote(v)}; `)
		.join("");

	if (isMac) {
		if (!command && Object.keys(env).length === 0) {
			await launchDetached("open", ["-a", "Terminal", cwd], { resolveShims: false });
			return;
		}
		const shellCmd = `cd ${shellQuote(cwd)} && ${exports}${command ?? ""}`;
		await launchDetached(
			"osascript",
			["-e", `tell application "Terminal" to do script ${appleScriptString(shellCmd)}`, "-e", 'tell application "Terminal" to activate'],
			{ resolveShims: false }
		);
		return;
	}

	const shellCmd = `${exports}${command ? `${command}; ` : ""}exec bash`;
	for (const terminal of LINUX_TERMINALS) {
		if (await findExecutable(terminal.cmd)) {
			await launchDetached(terminal.cmd, terminal.exec(shellCmd), { cwd, env: fullEnv, resolveShims: false });
			return;
		}
	}
	throw new Error("No terminal emulator found. Install gnome-terminal, konsole, kitty, alacritty or xterm.");
}

// ─── IDEs ────────────────────────────────────────────────────────────────────

export interface LaunchRequest {
	path: string;
	ide: string;
	command?: string;
}

export async function launchIde({ path: projectPath, ide, command }: LaunchRequest): Promise<void> {
	const cwd = normalizePath(projectPath);
	if (!existsSync(cwd)) throw new Error(`Folder does not exist: ${cwd}`);

	if (ide === "terminal") {
		await openTerminal(cwd);
		return;
	}

	const known = KNOWN_IDES[ide];
	const candidates: Array<{ exe: string; args: string[] }> = [];
	if (command && command.trim()) candidates.push(splitCommand(command));
	for (const c of known?.commands ?? []) candidates.push({ exe: c, args: [] });
	if (isWindows) for (const p of known?.windowsPaths ?? []) candidates.push({ exe: p, args: [] });

	for (const candidate of candidates) {
		const exe = await findExecutable(candidate.exe);
		if (!exe) continue;
		const base = path.basename(exe).toLowerCase().replace(/\.(exe|cmd|bat)$/, "");
		if (known?.terminal || TERMINAL_EDITORS.has(base)) {
			const line = [exe, ...candidate.args, "."].map((a) => (isWindows ? (a.includes(" ") ? `"${a}"` : a) : shellQuote(a))).join(" ");
			await openTerminal(cwd, line);
			return;
		}
		await launchDetached(exe, [...candidate.args, cwd], { cwd });
		return;
	}

	if (isMac && known?.macApp && (await macAppExists(known.macApp))) {
		await launchDetached("open", ["-a", known.macApp, cwd], { resolveShims: false });
		return;
	}

	const name = known?.name ?? (command || ide);
	throw new Error(
		`${name} could not be found.\n\nMake sure its command-line launcher is installed and on your PATH, or set the full path to the executable in Settings › IDEs.`
	);
}

export async function detectInstalledIDEs(): Promise<Array<{ id: string; name: string; command: string }>> {
	const results = await Promise.all(
		Object.entries(KNOWN_IDES).map(async ([id, ide]) => {
			for (const cmd of ide.commands) {
				if (await findExecutable(cmd)) return { id, name: ide.name, command: cmd };
			}
			if (isWindows) {
				const found = (ide.windowsPaths ?? []).find((p) => existsSync(p));
				if (found) return { id, name: ide.name, command: found };
			}
			if (isMac && ide.macApp && (await macAppExists(ide.macApp))) {
				return { id, name: ide.name, command: ide.commands[0] };
			}
			return null;
		})
	);
	return results.filter((r): r is { id: string; name: string; command: string } => r !== null);
}

// ─── Dev server ──────────────────────────────────────────────────────────────

const DEFAULT_DEV_ARGS: Record<PackageManager, string> = {
	npm: "npm run dev",
	yarn: "yarn dev",
	pnpm: "pnpm run dev",
	bun: "bun run dev"
};

export async function runDevServer(projectPath: string, customCommand?: string, envVars?: unknown, packageManager?: PackageManager, title?: string) {
	const cwd = normalizePath(projectPath);
	const pm = packageManager ?? detectPackageManager(cwd) ?? "npm";
	const command = customCommand && customCommand.trim() ? customCommand.trim() : DEFAULT_DEV_ARGS[pm] ?? DEFAULT_DEV_ARGS.npm;
	await openTerminal(cwd, command, sanitizeEnv(envVars), title);
	return { command };
}

export function registerLaunchIpc(onLaunched: (projectId: string) => void) {
	handle("launch:ide", async (_e, request) => {
		if (!request || typeof request !== "object") throw new Error("Invalid launch request");
		const r = request as Record<string, unknown>;
		await launchIde({
			path: assertString(r.path, "path"),
			ide: assertString(r.ide, "ide"),
			command: typeof r.command === "string" ? r.command : undefined
		});
		if (typeof r.projectId === "string") onLaunched(r.projectId);
		return true;
	});
	handle("detect:installedIDEs", () => detectInstalledIDEs().catch(() => []));
	handle("run:devServer", (_e, p, cmd, env, pm, title) =>
		runDevServer(
			assertString(p, "path"),
			typeof cmd === "string" ? cmd : undefined,
			env,
			pm === "npm" || pm === "yarn" || pm === "pnpm" || pm === "bun" ? pm : undefined,
			typeof title === "string" ? title : undefined
		)
	);
}
