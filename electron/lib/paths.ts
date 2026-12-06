import path from "node:path";
import { homedir } from "node:os";

/** Expands `~`, resolves to an absolute path and rejects anything that is not a non-empty string. */
export function normalizePath(input: unknown): string {
	if (typeof input !== "string" || !input.trim()) {
		throw new Error("Invalid path");
	}
	let p = input.trim();
	if (p === "~" || p.startsWith("~/") || p.startsWith("~\\")) {
		p = path.join(homedir(), p.slice(1));
	}
	return path.resolve(p);
}

/**
 * Resolves a module path (relative to the project root, or absolute) to an absolute path.
 * Relative paths may use either separator and may not escape the project root.
 */
export function resolveModulePath(projectRoot: string, modulePath: unknown): string {
	if (typeof modulePath !== "string" || !modulePath.trim() || modulePath.trim() === ".") {
		return projectRoot;
	}
	const raw = modulePath.trim();
	if (path.isAbsolute(raw) || raw.startsWith("~")) {
		return normalizePath(raw);
	}
	const segments = raw.split(/[/\\]+/).filter((s) => s && s !== ".");
	const full = path.resolve(projectRoot, ...segments);
	const rel = path.relative(projectRoot, full);
	if (rel.startsWith("..") || path.isAbsolute(rel)) {
		throw new Error("Module path escapes the project root");
	}
	return full;
}

export function assertString(value: unknown, name: string): string {
	if (typeof value !== "string") throw new Error(`Invalid ${name}`);
	return value;
}
