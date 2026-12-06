import type { Category } from "./Category";

export type PackageManager = "npm" | "yarn" | "pnpm" | "bun";

export type IDE = {
	id: string;
	name: string;
	/** Executable name on PATH or an absolute path to the executable. */
	command: string;
	isDefault?: boolean;
};

export type Settings = {
	defaultIde: string;
	autoTechStackDetection: boolean;
	customIdes: IDE[];
	defaultPackageManager?: PackageManager;
	categories: Category[];
};
