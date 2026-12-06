export type Module = {
	id: string;
	name: string;
	path: string; // Relative to the project root, or absolute
	techStack: string[];
	defaultIde: string;
	lastOpenedAt?: number;
	devServerCommand?: string;
};
