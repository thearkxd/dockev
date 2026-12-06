import type { Module } from "./Module";

export type ProjectConfig = {
	devServerCommand?: string; // Custom dev server command (e.g. "npm run dev", "yarn start")
	environmentVariables?: Record<string, string>;
	techStackVersions?: Record<string, string>; // Technology name -> version
};

export type Project = {
	id: string;
	name: string;
	path: string;
	category: string;
	tags: string[];
	/** IDE id from Settings › IDEs (e.g. "vscode", "cursor" or a custom id). */
	defaultIde: string;
	lastOpenedAt?: number;
	modules?: Module[];
	config?: ProjectConfig;
	color?: string;
	description?: string;
	favorite?: boolean;
	archived?: boolean;
	notes?: string;
};
