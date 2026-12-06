import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent, type MouseEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Sidebar, viewKey, type LibraryView } from "../components/layout/Sidebar";
import { TitleBar, TITLEBAR_HEIGHT } from "../components/layout/TitleBar";
import { PinnedCard, ProjectGridCard, ProjectRow, ROW_GRID, type ProjectItemProps } from "../components/project/ProjectCard";
import { ProjectContextMenu } from "../components/project/ProjectContextMenu";
import { AddProjectModal } from "../components/modals/AddProjectModal";
import { ProjectConfigModal } from "../components/modals/ProjectConfigModal";
import { Symbol } from "../components/ui/Symbol";
import { useProjects } from "../state/ProjectsContext";
import { useNow } from "../hooks/useNow";
import type { Project } from "../types/Project";

type SortOption = "recent" | "name-asc" | "name-desc" | "category";
type ViewMode = "list" | "grid";

const SORT_LABELS: Record<SortOption, string> = {
	recent: "Last opened",
	"name-asc": "Name A–Z",
	"name-desc": "Name Z–A",
	category: "Category"
};

const VIEW_TITLES: Record<LibraryView["kind"], string> = {
	all: "Projects",
	favorites: "Favorites",
	recent: "Recent",
	archived: "Archived",
	category: ""
};

function usePersistentState<T extends string>(key: string, initial: T): [T, (v: T) => void] {
	const [value, setValue] = useState<T>(() => (localStorage.getItem(key) as T) || initial);
	return [
		value,
		(v: T) => {
			localStorage.setItem(key, v);
			setValue(v);
		}
	];
}

function SortMenu({ value, onChange }: { value: SortOption; onChange: (v: SortOption) => void }) {
	const [open, setOpen] = useState(false);
	const ref = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (!open) return;
		const close = (e: globalThis.MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
		document.addEventListener("mousedown", close);
		return () => document.removeEventListener("mousedown", close);
	}, [open]);

	return (
		<div className="relative" ref={ref}>
			<button className="btn-secondary text-text-secondary" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
				{SORT_LABELS[value]}
				<Symbol name="expand_more" size={16} />
			</button>
			{open && (
				<div role="menu" className="absolute right-0 top-full z-30 mt-1 w-44 rounded-xl border border-border-strong bg-elevated p-1 shadow-popover">
					{(Object.keys(SORT_LABELS) as SortOption[]).map((option) => (
						<button
							key={option}
							role="menuitemradio"
							aria-checked={value === option}
							onClick={() => {
								onChange(option);
								setOpen(false);
							}}
							className="flex h-8 w-full items-center justify-between rounded-md px-2 text-left hover:bg-elevated-hover"
						>
							{SORT_LABELS[option]}
							{value === option && <Symbol name="check" size={15} />}
						</button>
					))}
				</div>
			)}
		</div>
	);
}

export function ProjectsPage() {
	const { projects, missing, toggleFavorite, openProject, updateProject } = useProjects();
	const navigate = useNavigate();
	const now = useNow();

	const [view, setView] = useState<LibraryView>({ kind: "all" });
	const [sort, setSort] = usePersistentState<SortOption>("dockev_sort", "recent");
	const [mode, setMode] = usePersistentState<ViewMode>("dockev_view_mode", "list");
	const [addOpen, setAddOpen] = useState(false);
	const [droppedPath, setDroppedPath] = useState<string | undefined>();
	const [isDragging, setIsDragging] = useState(false);
	const [editing, setEditing] = useState<Project | null>(null);
	const [menu, setMenu] = useState<{ project: Project; x: number; y: number } | null>(null);
	const contentRef = useRef<HTMLDivElement>(null);
	const location = useLocation();

	// "Add project…" from the command palette.
	useEffect(() => {
		if ((location.state as { addProject?: boolean } | null)?.addProject) {
			setAddOpen(true);
			navigate(".", { replace: true, state: null });
		}
	}, [location.state, navigate]);

	const visible = useMemo(() => {
		let list = projects.filter((p) => (view.kind === "archived" ? p.archived : !p.archived));
		if (view.kind === "favorites") list = list.filter((p) => p.favorite);
		if (view.kind === "recent") list = list.filter((p) => p.lastOpenedAt).sort((a, b) => (b.lastOpenedAt ?? 0) - (a.lastOpenedAt ?? 0)).slice(0, 20);
		if (view.kind === "category") list = list.filter((p) => p.category === view.name);
		if (view.kind === "recent") return list;
		return [...list].sort((a, b) => {
			switch (sort) {
				case "name-asc":
					return a.name.localeCompare(b.name);
				case "name-desc":
					return b.name.localeCompare(a.name);
				case "category":
					return a.category.localeCompare(b.category) || a.name.localeCompare(b.name);
				default:
					return (b.lastOpenedAt ?? 0) - (a.lastOpenedAt ?? 0) || a.name.localeCompare(b.name);
			}
		});
	}, [projects, view, sort]);

	const pinned = view.kind === "all" ? visible.filter((p) => p.favorite).slice(0, 6) : [];
	const missingCount = visible.filter((p) => missing.has(p.path)).length;
	const title = view.kind === "category" ? view.name : VIEW_TITLES[view.kind];

	const openContextMenu = useCallback((project: Project, e: MouseEvent) => {
		e.preventDefault();
		setMenu({ project, x: e.clientX, y: e.clientY });
	}, []);

	const itemProps = (project: Project): ProjectItemProps => ({
		project,
		now,
		missing: missing.has(project.path),
		onSelect: (p) => navigate(`/project/${p.id}`),
		onOpen: (p) => openProject(p),
		onOpenTerminal: (p) => openProject(p, { ideId: "terminal" }),
		onContextMenu: openContextMenu,
		onToggleFavorite: (p) => toggleFavorite(p.id)
	});

	// Arrow-key navigation between cards/rows.
	const onContentKeyDown = (e: KeyboardEvent) => {
		if (!["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
		const items = Array.from(contentRef.current?.querySelectorAll<HTMLElement>("[data-project-item]") ?? []);
		const index = items.indexOf(document.activeElement as HTMLElement);
		if (index === -1) return;
		e.preventDefault();
		const delta = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
		items[Math.max(0, Math.min(items.length - 1, index + delta))]?.focus();
	};

	// Drag a folder onto the window to add it.
	const onDrop = (e: DragEvent) => {
		e.preventDefault();
		setIsDragging(false);
		const file = e.dataTransfer.files[0];
		const path = file && window.dockevFiles?.getPathForFile(file);
		if (path) {
			setDroppedPath(path);
			setAddOpen(true);
		}
	};

	return (
		<>
			<TitleBar wideSearch />
			<div
				className="flex h-screen w-full overflow-hidden"
				style={{ paddingTop: TITLEBAR_HEIGHT }}
				onDragOver={(e) => {
					if (e.dataTransfer.types.includes("Files")) {
						e.preventDefault();
						setIsDragging(true);
					}
				}}
				onDragLeave={(e) => e.currentTarget === e.target && setIsDragging(false)}
				onDrop={onDrop}
			>
				<Sidebar projects={projects} view={view} onViewChange={setView} />

				<main ref={contentRef} onKeyDown={onContentKeyDown} className="relative min-w-0 flex-1 overflow-y-auto">
					<div className="mx-auto flex max-w-[1280px] flex-col gap-8 px-10 pb-12 pt-8">
						<div className="flex flex-wrap items-end gap-3">
							<div className="min-w-[200px] flex-1">
								<h1 className="text-2xl font-semibold tracking-[-0.02em]">{title}</h1>
								<p className="mt-1.5 text-text-muted">
									{visible.length} project{visible.length === 1 ? "" : "s"}
									{missingCount > 0 && <span className="text-warning"> · {missingCount} with a missing folder</span>}
								</p>
							</div>
							<div role="group" aria-label="View" className="flex rounded-lg border border-border-dark bg-surface-dark p-0.5">
								{(["grid", "list"] as ViewMode[]).map((m) => (
									<button
										key={m}
										aria-label={m === "grid" ? "Grid view" : "List view"}
										aria-pressed={mode === m}
										onClick={() => setMode(m)}
										className={`flex h-[26px] w-[30px] items-center justify-center rounded-md transition-colors ${mode === m ? "bg-elevated-hover text-text-primary" : "text-text-muted hover:text-text-primary"}`}
									>
										<Symbol name={m === "grid" ? "grid_view" : "view_list"} size={16} />
									</button>
								))}
							</div>
							{view.kind !== "recent" && <SortMenu value={sort} onChange={setSort} />}
							<button className="btn-primary" onClick={() => setAddOpen(true)}>
								<Symbol name="add" size={16} />
								Add project
							</button>
						</div>

						{pinned.length > 0 && (
							<section aria-labelledby="pinned-heading" className="flex flex-col gap-3">
								<h2 id="pinned-heading" className="text-xs font-medium text-text-muted">
									Pinned
								</h2>
								<div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3">
									{pinned.map((project) => (
										<PinnedCard key={project.id} {...itemProps(project)} />
									))}
								</div>
							</section>
						)}

						{visible.length === 0 ? (
							<EmptyState view={view} onAdd={() => setAddOpen(true)} hasProjects={projects.length > 0} />
						) : (
							<section aria-labelledby="all-heading" className="flex flex-col gap-3">
								{pinned.length > 0 && (
									<h2 id="all-heading" className="text-xs font-medium text-text-muted">
										All projects
									</h2>
								)}
								{mode === "list" ? (
									<div className="overflow-x-auto rounded-2xl border border-border-dark">
										<div role="table" aria-label="Projects" className="min-w-[760px]">
											<div role="row" className={`${ROW_GRID} border-b border-border-dark px-4 py-2.5 text-2xs font-medium uppercase tracking-[0.05em] text-text-muted`}>
												<span role="columnheader">Name</span>
												<span role="columnheader">Branch</span>
												<span role="columnheader">Status</span>
												<span role="columnheader">Stack</span>
												<span role="columnheader">Opened</span>
												<span role="columnheader" className="sr-only">
													Actions
												</span>
											</div>
											{visible.map((project) => (
												<ProjectRow key={project.id} {...itemProps(project)} />
											))}
										</div>
									</div>
								) : (
									<div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-3">
										{visible.map((project) => (
											<ProjectGridCard key={project.id} {...itemProps(project)} />
										))}
									</div>
								)}
								<p className="text-2xs text-text-muted">
									<kbd className="kbd">↑</kbd> <kbd className="kbd">↓</kbd> navigate · <kbd className="kbd">↵</kbd> open · <kbd className="kbd">Ctrl ↵</kbd> terminal ·{" "}
									<kbd className="kbd">Shift ↵</kbd> details · right-click for more
								</p>
							</section>
						)}
					</div>

					{isDragging && (
						<div className="pointer-events-none fixed inset-0 z-50 m-3 mt-14 flex items-center justify-center rounded-2xl border border-dashed border-text-muted bg-background-dark/80">
							<div className="flex flex-col items-center gap-2 text-text-secondary">
								<Symbol name="create_new_folder" size={28} />
								Drop a folder to add it as a project
							</div>
						</div>
					)}
				</main>
			</div>

			{menu && (
				<ProjectContextMenu
					key={viewKey(view) + menu.project.id + menu.x}
					project={menu.project}
					position={{ x: menu.x, y: menu.y }}
					onClose={() => setMenu(null)}
					onEdit={setEditing}
				/>
			)}
			<AddProjectModal
				isOpen={addOpen}
				initialPath={droppedPath}
				onClose={() => {
					setAddOpen(false);
					setDroppedPath(undefined);
				}}
			/>
			{editing && (
				<ProjectConfigModal
					isOpen
					project={editing}
					onClose={() => setEditing(null)}
					onSave={(updates) => {
						updateProject(editing.id, updates);
						setEditing(null);
					}}
				/>
			)}
		</>
	);
}

function EmptyState({ view, onAdd, hasProjects }: { view: LibraryView; onAdd: () => void; hasProjects: boolean }) {
	const copy: Record<string, { icon: string; title: string; text: string }> = {
		favorites: { icon: "star", title: "No favorites yet", text: "Star a project from its right-click menu to pin it here." },
		recent: { icon: "schedule", title: "Nothing opened yet", text: "Projects you open from Dockev show up here." },
		archived: { icon: "inventory_2", title: "Archive is empty", text: "Archived projects are hidden from every other view." },
		category: { icon: "folder", title: "No projects in this category", text: "Assign a category when adding or editing a project." },
		all: hasProjects
			? { icon: "folder", title: "No projects", text: "Everything is archived." }
			: { icon: "create_new_folder", title: "Add your first project", text: "Pick a folder or drop one onto this window." }
	};
	const { icon, title, text } = copy[view.kind];
	return (
		<div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
			<div className="flex size-10 items-center justify-center rounded-xl bg-elevated text-text-secondary">
				<Symbol name={icon} size={20} />
			</div>
			<div>
				<h3 className="font-medium">{title}</h3>
				<p className="mt-1 text-text-muted">{text}</p>
			</div>
			{view.kind === "all" && (
				<button className="btn-primary mt-1" onClick={onAdd}>
					<Symbol name="add" size={16} />
					Add project
				</button>
			)}
		</div>
	);
}
