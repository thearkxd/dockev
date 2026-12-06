import { spawn } from "cross-spawn";
import { spawn as nodeSpawn } from "node:child_process";
import which from "which";
import { existsSync } from "node:fs";
import path from "node:path";

export interface RunResult {
	code: number | null;
	stdout: string;
	stderr: string;
}

export interface RunOptions {
	cwd?: string;
	env?: NodeJS.ProcessEnv;
	timeoutMs?: number;
	maxBuffer?: number;
	onOutput?: (chunk: string) => void;
}

/**
 * Runs a command without a shell and collects its output.
 * cross-spawn takes care of Windows `.cmd` shims and argument quoting,
 * so paths with spaces or shell metacharacters are passed through safely.
 */
export function run(command: string, args: string[], options: RunOptions = {}): Promise<RunResult> {
	const { cwd, env, timeoutMs = 30_000, maxBuffer = 8 * 1024 * 1024, onOutput } = options;
	return new Promise((resolve, reject) => {
		const child = spawn(command, args, {
			cwd,
			env: env ?? process.env,
			windowsHide: true,
			stdio: ["ignore", "pipe", "pipe"]
		});
		let stdout = "";
		let stderr = "";
		let settled = false;
		const finish = (fn: () => void) => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			fn();
		};
		const timer = setTimeout(() => {
			child.kill();
			finish(() => reject(new Error(`${command} timed out after ${Math.round(timeoutMs / 1000)}s`)));
		}, timeoutMs);

		child.stdout?.on("data", (chunk: Buffer) => {
			const text = chunk.toString();
			if (stdout.length < maxBuffer) stdout += text;
			onOutput?.(text);
		});
		child.stderr?.on("data", (chunk: Buffer) => {
			const text = chunk.toString();
			if (stderr.length < maxBuffer) stderr += text;
			onOutput?.(text);
		});
		child.on("error", (error) => finish(() => reject(error)));
		child.on("close", (code) => finish(() => resolve({ code, stdout, stderr })));
	});
}

/** Returns the absolute path of an executable, or null when it cannot be found. */
export async function findExecutable(command: string): Promise<string | null> {
	if (!command) return null;
	if (path.isAbsolute(command)) return existsSync(command) ? command : null;
	try {
		return await which(command, { nothrow: true });
	} catch {
		return null;
	}
}

export interface DetachedOptions {
	cwd?: string;
	env?: NodeJS.ProcessEnv;
	/** Pass the args to the program verbatim (used for `cmd.exe /c start …`). */
	verbatim?: boolean;
	/** Use cross-spawn (resolves Windows .cmd shims). Defaults to true. */
	resolveShims?: boolean;
	/** Hide the (console) window of the spawned process itself. Defaults to true. */
	hide?: boolean;
}

/**
 * Starts a GUI / terminal process that outlives Dockev.
 * Resolves once the OS reports the process started, rejects on spawn errors.
 */
export function launchDetached(command: string, args: string[], options: DetachedOptions = {}): Promise<void> {
	const { cwd, env, verbatim = false, resolveShims = true, hide = true } = options;
	return new Promise((resolve, reject) => {
		const spawnOptions = {
			cwd,
			env: env ?? process.env,
			detached: true,
			stdio: "ignore" as const,
			windowsHide: hide,
			windowsVerbatimArguments: verbatim
		};
		const child = resolveShims ? spawn(command, args, spawnOptions) : nodeSpawn(command, args, spawnOptions);
		child.once("error", reject);
		child.once("spawn", () => {
			child.unref();
			resolve();
		});
	});
}

/** Quotes a string for POSIX shells. */
export function shellQuote(value: string): string {
	return `'${value.replace(/'/g, `'\\''`)}'`;
}

/** Escapes a string for use inside an AppleScript string literal. */
export function appleScriptString(value: string): string {
	return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

const ENV_KEY = /^[A-Za-z_][A-Za-z0-9_]*$/;

/** Drops invalid keys / non-string values from a renderer-provided env map. */
export function sanitizeEnv(env: unknown): Record<string, string> {
	const out: Record<string, string> = {};
	if (!env || typeof env !== "object") return out;
	for (const [key, value] of Object.entries(env as Record<string, unknown>)) {
		if (ENV_KEY.test(key) && typeof value === "string") out[key] = value;
	}
	return out;
}

/**
 * GUI apps on macOS start with a minimal PATH (no Homebrew, no `code` shim).
 * Read the login shell's PATH once so CLI launchers can be found.
 */
export async function fixMacPath(): Promise<void> {
	if (process.platform !== "darwin") return;
	const shell = process.env.SHELL || "/bin/zsh";
	try {
		const result = await run(shell, ["-ilc", 'printf "__PATH__%s__PATH__" "$PATH"'], { timeoutMs: 4_000 });
		const match = result.stdout.match(/__PATH__(.*)__PATH__/);
		if (match?.[1]) process.env.PATH = match[1];
	} catch {
		// keep the default PATH
	}
}
