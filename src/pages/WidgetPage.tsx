import { useMemo, useState } from "react";
import { WidgetLayout } from "../components/widget/WidgetLayout";
import { Symbol } from "../components/ui/Symbol";
import { useProjects } from "../state/ProjectsContext";
import { categoryColor } from "../components/project/ProjectCard";
import { DEFAULT_PROJECT_COLOR } from "../utils/colorUtils";
import { useGitSummary } from "../hooks/useGitSummary";
import type { Project } from "../types/Project";

function WidgetRow({ project, active, onHover }: { project: Project; active: boolean; onHover: () => void }) {
	const { openProject } = useProjects();
	const git = useGitSummary(project.path);
	return (
		<div
			role="option"
			aria-selected={active}
			onMouseMove={onHover}
			onClick={() => openProject(project)}
			className={`group flex h-11 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 ${active ? "bg-elevated" : "hover:bg-elevated/60"}`}
		>
			<span className="size-2 flex-none rounded-full" style={{ backgroundColor: project.color || categoryColor(project.category) || DEFAULT_PROJECT_COLOR }} />
			<span className="min-w-0 flex-1">
				<span className="block truncate font-medium">{project.name}</span>
				<span className="block truncate font-mono text-2xs text-text-muted">
					{git ? `${git.branch}${git.changes ? ` · ${git.changes} changed` : ""}` : project.path.split(/[\\/]/).pop()}
				</span>
			</span>
			<span className="flex gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
				<button
					aria-label={`Open ${project.name} in terminal`}
					title="Terminal"
					className="btn-icon size-7"
					onClick={(e) => {
						e.stopPropagation();
						openProject(project, { ideId: "terminal" });
					}}
				>
					<Symbol name="terminal" size={15} />
				</button>
				<button
					aria-label={`Reveal ${project.name}`}
					title="Reveal folder"
					className="btn-icon size-7"
					onClick={(e) => {
						e.stopPropagation();
						window.dockevShell?.openFolder(project.path).catch(() => undefined);
					}}
				>
					<Symbol name="folder_open" size={15} />
				</button>
			</span>
		</div>
	);
}

export function WidgetPage() {
	const { projects, openProject } = useProjects();
	const [query, setQuery] = useState("");
	const [selected, setSelected] = useState(0);

	const list = useMemo(() => {
		const q = query.trim().toLowerCase();
		return projects
			.filter((p) => !p.archived)
			.filter((p) => !q || p.name.toLowerCase().includes(q) || p.path.toLowerCase().includes(q) || p.tags.some((t) => t.toLowerCase().includes(q)))
			.sort((a, b) => Number(!!b.favorite) - Number(!!a.favorite) || (b.lastOpenedAt ?? 0) - (a.lastOpenedAt ?? 0) || a.name.localeCompare(b.name));
	}, [projects, query]);

	const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === "ArrowDown") setSelected((s) => Math.min(list.length - 1, s + 1));
		else if (e.key === "ArrowUp") setSelected((s) => Math.max(0, s - 1));
		else if (e.key === "Enter" && list[selected]) openProject(list[selected], e.ctrlKey || e.metaKey ? { ideId: "terminal" } : undefined);
		else if (e.key === "Escape") window.dockevWindow?.widget.toggle();
		else return;
		e.preventDefault();
	};

	return (
		<WidgetLayout
			searchQuery={query}
			onSearchChange={(q) => {
				setQuery(q);
				setSelected(0);
			}}
			onKeyDown={onKeyDown}
		>
			<div role="listbox" aria-label="Projects">
				{list.map((project, i) => (
					<WidgetRow key={project.id} project={project} active={i === selected} onHover={() => setSelected(i)} />
				))}
				{list.length === 0 && <p className="py-8 text-center text-xs text-text-muted">{projects.length ? "No matches" : "No projects yet"}</p>}
			</div>
		</WidgetLayout>
	);
}
