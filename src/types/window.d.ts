import type { PackageManager } from "./Settings";

export {};

export type GitFileStatus = "modified" | "added" | "deleted" | "renamed" | "untracked" | "conflicted";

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
	files: Array<{ name: string; status: GitFileStatus; staged: boolean }>;
}

export interface ProjectDetails {
	name?: string;
	description?: string;
	version?: string;
	author?: string;
	license?: string;
	repository?: string;
	homepage?: string;
	readme?: string;
	readmeTruncated?: boolean;
	scripts?: string[];
	packageManager?: PackageManager;
}

export interface ProjectStats {
	size: number;
	fileCount: number;
	folderCount: number;
	created: number;
	modified: number;
	language?: string;
	partial?: boolean;
}

export interface DetectedModule {
	name: string;
	path: string;
	techStack: string[];
	confidence: number;
}

export interface NodeModulesStatus {
	root: { hasNodeModules: boolean; hasPackageJson: boolean };
	modules: Array<{ name: string; path: string; hasNodeModules: boolean; hasPackageJson: boolean }>;
}

export interface MoveProgress {
	phase: "preparing" | "moving" | "cleaning" | "complete" | "error";
	currentFile?: string;
	filesProcessed?: number;
	totalFiles?: number;
	error?: string;
}

export interface LaunchRequest {
	path: string;
	ide: string;
	command?: string;
	projectId?: string;
}

export interface TrayProject {
	id: string;
	name: string;
	path: string;
	ide: string;
	ideCommand?: string;
}

export type UpdateState =
	| { status: "unsupported"; reason: string }
	| { status: "idle"; lastChecked?: number }
	| { status: "checking" }
	| { status: "available"; version: string }
	| { status: "downloading"; version: string; percent: number }
	| { status: "downloaded"; version: string; notes?: string }
	| { status: "not-available"; lastChecked: number }
	| { status: "error"; message: string };

export interface LaunchAtLoginState {
	supported: boolean;
	enabled: boolean;
}

type Unsubscribe = () => void;

declare global {
	interface Window {
		dockevWindow?: {
			platform: string;
			minimize: () => Promise<void>;
			maximize: () => Promise<void>;
			close: () => Promise<void>;
			openExternal: (url: string) => Promise<void>;
			startup: {
				get: () => Promise<LaunchAtLoginState>;
				set: (enabled: boolean) => Promise<LaunchAtLoginState>;
			};
			widget: {
				toggle: () => Promise<void>;
				resize: (width: number, height: number) => Promise<void>;
				openDashboard: () => Promise<void>;
				setPinned: (isPinned: boolean) => Promise<void>;
			};
			launch: {
				ide: (request: LaunchRequest) => Promise<boolean>;
			};
			run: {
				devServer: (
					projectPath: string,
					customCommand?: string,
					envVars?: Record<string, string>,
					packageManager?: PackageManager,
					title?: string
				) => Promise<{ command: string }>;
			};
			git: {
				getSummary: (projectPath: string) => Promise<GitSummary | null>;
				getStatus: (projectPath: string) => Promise<GitStatus | null>;
				getRemoteUrl: (projectPath: string) => Promise<string | null>;
				getDiff: (projectPath: string, filePath?: string) => Promise<string | null>;
				diagnose: (projectPath: string) => Promise<"repo" | "none" | "unsafe">;
				trustDirectory: (projectPath: string) => Promise<boolean>;
			};
		};
		dockevUpdater?: {
			getState: () => Promise<UpdateState>;
			getVersion: () => Promise<string>;
			check: () => Promise<UpdateState>;
			install: () => Promise<boolean>;
			onState: (callback: (state: UpdateState) => void) => Unsubscribe;
		};
		dockevFiles?: {
			getPathForFile: (file: File) => string;
		};
		dockevDialog?: {
			selectFolder: () => Promise<string | null>;
		};
		dockevShell?: {
			openFolder: (folderPath: string) => Promise<boolean>;
		};
		dockevDetect?: {
			modules: (projectPath: string) => Promise<DetectedModule[]>;
			installedIDEs: () => Promise<Array<{ id: string; name: string; command: string }>>;
		};
		dockevProject?: {
			getDetails: (projectPath: string) => Promise<ProjectDetails | null>;
			getStats: (projectPath: string) => Promise<ProjectStats | null>;
			exists: (paths: string[]) => Promise<Record<string, boolean>>;
			moveFolder: (
				sourcePath: string,
				destinationDir: string,
				excludeNodeModules: boolean,
				deleteSource: boolean
			) => Promise<{ success: boolean; newPath?: string; error?: string }>;
			checkNodeModules: (projectPath: string, modulePaths?: string[]) => Promise<NodeModulesStatus>;
			installPackages: (
				projectPath: string,
				packageManager: PackageManager,
				modulePath?: string
			) => Promise<{ success: boolean; error?: string }>;
			onInstallOutput: (callback: (chunk: string) => void) => Unsubscribe;
			onMoveProgress: (callback: (progress: MoveProgress) => void) => Unsubscribe;
			onProjectOpened: (callback: (projectId: string) => void) => Unsubscribe;
			syncProjects: (projects: TrayProject[]) => Promise<void>;
		};
	}
}
