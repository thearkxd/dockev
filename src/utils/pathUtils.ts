export function isAbsolutePath(p: string): boolean {
	return /^([A-Za-z]:[\\/]|\\\\|\/|~)/.test(p);
}

/** Joins a project path with a module path (relative or absolute), using the project's separator. */
export function joinModulePath(projectPath: string, modulePath: string): string {
	if (!modulePath || modulePath === ".") return projectPath;
	if (isAbsolutePath(modulePath)) return modulePath;
	const sep = projectPath.includes("\\") ? "\\" : "/";
	const clean = modulePath.split(/[\\/]+/).filter((s) => s && s !== ".").join(sep);
	return `${projectPath.replace(/[\\/]+$/, "")}${sep}${clean}`;
}

/** Shortens a path for display: replaces the home folder with ~ (best effort). */
export function displayPath(p: string): string {
	return p.replace(/^[A-Za-z]:\\Users\\[^\\]+/i, "~").replace(/^\/(Users|home)\/[^/]+/, "~");
}

export const isMac = typeof navigator !== "undefined" && /Mac/i.test(navigator.platform);
export const modKey = isMac ? "⌘" : "Ctrl";
