import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import toast from "react-hot-toast";
import type { Project } from "../types/Project";
import { createId, storage } from "../utils/storage";
import { settingsStorage } from "../utils/settingsStorage";
import { getProjectColor } from "../utils/colorUtils";
import { resolveIde } from "../utils/ideUtils";

export type NewProjectInput = Pick<Project, "name" | "path" | "category" | "defaultIde" | "tags"> &
	Partial<Pick<Project, "color" | "description">>;

interface OpenOptions {
	/** IDE id; defaults to the project's default IDE, then the global default. */
	ideId?: string;
	/** Folder to open (e.g. a module); defaults to the project path. */
	path?: string;
}

interface ProjectsContextValue {
	projects: Project[];
	missing: Set<string>;
	addProject: (input: NewProjectInput) => Project;
	addProjects: (inputs: NewProjectInput[]) => number;
	updateProject: (id: string, updates: Partial<Project>) => void;
	replaceProjects: (projects: Project[]) => void;
	deleteProject: (id: string) => void;
	toggleFavorite: (id: string) => void;
	setArchived: (id: string, archived: boolean) => void;
	openProject: (project: Project, options?: OpenOptions) => Promise<boolean>;
	refreshMissing: () => void;
}

const ProjectsContext = createContext<ProjectsContextValue | null>(null);

async function detectIdesOnFirstLaunch() {
	if (localStorage.getItem("dockev_ides_detected") || !window.dockevDetect?.installedIDEs) return;
	try {
		const detected = await window.dockevDetect.installedIDEs();
		const settings = settingsStorage.getSettings();
		const existing = new Set(settings.customIdes.map((ide) => ide.id));
		detected.filter((ide) => !existing.has(ide.id)).forEach((ide) => settingsStorage.addCustomIDE(ide));
		const ids = new Set(settingsStorage.getAllIDEs().map((ide) => ide.id));
		if (detected.length > 0 && !ids.has(settings.defaultIde)) {
			settingsStorage.updateSetting("defaultIde", detected[0].id);
		}
		localStorage.setItem("dockev_ides_detected", "true");
	} catch (error) {
		console.error("Error detecting installed IDEs:", error);
	}
}

/**
 * `readOnly` is used by the widget window: it never writes to storage (the main window owns the data)
 * and reloads whenever the main window saves.
 */
export function ProjectsProvider({ children, readOnly = false }: { children: ReactNode; readOnly?: boolean }) {
	const [projects, setProjects] = useState<Project[]>(() => storage.getProjects());
	const [missing, setMissing] = useState<Set<string>>(new Set());
	const projectsRef = useRef(projects);
	useLayoutEffect(() => {
		projectsRef.current = projects;
	}, [projects]);

	useEffect(() => {
		if (readOnly) {
			const reload = () => setProjects(storage.getProjects());
			window.addEventListener("storage", reload);
			return () => window.removeEventListener("storage", reload);
		}
		detectIdesOnFirstLaunch();
	}, [readOnly]);

	// Persist + keep the tray menu in sync.
	useEffect(() => {
		if (readOnly) return;
		try {
			storage.saveProjects(projects);
		} catch {
			toast.error("Could not save projects — local storage is full.");
		}
		const tray = projects
			.filter((p) => !p.archived)
			.sort((a, b) => (b.lastOpenedAt ?? 0) - (a.lastOpenedAt ?? 0))
			.map((p) => {
				const ide = resolveIde(p.defaultIde);
				return { id: p.id, name: p.name, path: p.path, ide: ide.id, ideCommand: ide.command };
			});
		window.dockevProject?.syncProjects(tray).catch(() => undefined);
	}, [projects, readOnly]);

	const updateProject = useCallback((id: string, updates: Partial<Project>) => {
		setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
	}, []);

	// Any launch (cards, widget, tray, context menu) reports back here → "last opened" stays accurate.
	useEffect(() => {
		if (readOnly) return;
		return window.dockevProject?.onProjectOpened((projectId) => {
			updateProject(projectId, { lastOpenedAt: Date.now() });
		});
	}, [updateProject, readOnly]);

	const refreshMissing = useCallback(() => {
		const api = window.dockevProject?.exists;
		const paths = projectsRef.current.map((p) => p.path);
		if (!api || paths.length === 0) return;
		api(paths)
			.then((result) => setMissing(new Set(Object.entries(result).filter(([, ok]) => !ok).map(([p]) => p))))
			.catch(() => undefined);
	}, []);

	useEffect(() => {
		refreshMissing();
		window.addEventListener("focus", refreshMissing);
		return () => window.removeEventListener("focus", refreshMissing);
	}, [refreshMissing, projects.length]);

	const buildProject = useCallback((input: NewProjectInput, existingColors: string[]): Project => {
		return {
			id: createId(),
			name: input.name,
			path: input.path,
			category: input.category,
			tags: input.tags,
			defaultIde: input.defaultIde,
			color: getProjectColor(input.color, existingColors),
			description: input.description
		};
	}, []);

	const addProject = useCallback(
		(input: NewProjectInput) => {
			const project = buildProject(input, projectsRef.current.map((p) => p.color).filter((c): c is string => !!c));
			setProjects((prev) => [...prev, project]);
			return project;
		},
		[buildProject]
	);

	const addProjects = useCallback(
		(inputs: NewProjectInput[]) => {
			const known = new Set(projectsRef.current.map((p) => p.path.toLowerCase()));
			const colors = projectsRef.current.map((p) => p.color).filter((c): c is string => !!c);
			const fresh: Project[] = [];
			for (const input of inputs) {
				if (known.has(input.path.toLowerCase())) continue;
				known.add(input.path.toLowerCase());
				const project = buildProject(input, colors);
				if (project.color) colors.push(project.color);
				fresh.push(project);
			}
			if (fresh.length) setProjects((prev) => [...prev, ...fresh]);
			return fresh.length;
		},
		[buildProject]
	);

	/** Replaces the whole library (used by import). */
	const replaceProjects = useCallback((next: Project[]) => {
		setProjects(next);
	}, []);

	const deleteProject = useCallback((id: string) => {
		setProjects((prev) => prev.filter((p) => p.id !== id));
	}, []);

	const toggleFavorite = useCallback((id: string) => {
		setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, favorite: !p.favorite } : p)));
	}, []);

	const setArchived = useCallback((id: string, archived: boolean) => {
		setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, archived, favorite: archived ? false : p.favorite } : p)));
	}, []);

	const openProject = useCallback(async (project: Project, options: OpenOptions = {}) => {
		const launch = window.dockevWindow?.launch?.ide;
		if (!launch) {
			toast.error("Launching is only available in the desktop app.");
			return false;
		}
		const ide = options.ideId === "terminal" ? { id: "terminal", name: "Terminal", command: "" } : resolveIde(options.ideId ?? project.defaultIde);
		try {
			await launch({ path: options.path ?? project.path, ide: ide.id, command: ide.command || undefined, projectId: project.id });
			return true;
		} catch (error) {
			const message = error instanceof Error ? error.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, "") : String(error);
			toast.error(message, { duration: 6000 });
			return false;
		}
	}, []);

	const value = useMemo(
		() => ({ projects, missing, addProject, addProjects, updateProject, replaceProjects, deleteProject, toggleFavorite, setArchived, openProject, refreshMissing }),
		[projects, missing, addProject, addProjects, updateProject, replaceProjects, deleteProject, toggleFavorite, setArchived, openProject, refreshMissing]
	);

	return <ProjectsContext.Provider value={value}>{children}</ProjectsContext.Provider>;
}

export function useProjects() {
	const ctx = useContext(ProjectsContext);
	if (!ctx) throw new Error("useProjects must be used inside <ProjectsProvider>");
	return ctx;
}

/** Strips Electron's "Error invoking remote method" prefix from IPC errors. */
export function ipcErrorMessage(error: unknown): string {
	const message = error instanceof Error ? error.message : String(error);
	return message.replace(/^Error invoking remote method '[^']+': (Error: )?/, "");
}
