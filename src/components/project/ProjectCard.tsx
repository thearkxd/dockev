import type { KeyboardEvent, MouseEvent } from "react";
import type { Project } from "../../types/Project";
import type { GitSummary } from "../../types/window";
import { useGitSummary } from "../../hooks/useGitSummary";
import { formatTimeAgo } from "../../utils/time";
import { displayPath } from "../../utils/pathUtils";
import { settingsStorage } from "../../utils/settingsStorage";
import { DEFAULT_PROJECT_COLOR } from "../../utils/colorUtils";
import { Symbol } from "../ui/Symbol";

// ─── Shared bits ─────────────────────────────────────────────────────────────

export function categoryColor(category: string): string | undefined {
	return settingsStorage.getCategories().find((c) => c.name === category)?.color;
}

/** Technologies shown for a project: explicit tags first, then module tech. */
export function projectStack(project: Project): string[] {
	const stack = new Set<string>(project.tags);
	project.modules?.forEach((m) => m.techStack.forEach((t) => stack.add(t)));
	return [...stack];
}

export function GitStatusLabel({ summary, missing }: { summary: GitSummary | null | undefined; missing?: boolean }) {
	if (missing) {
		return (
			<span className="flex items-center gap-1.5 text-warning">
				<Symbol name="warning" size={14} />
				Folder missing
			</span>
		);
	}
	if (summary === undefined) return <span className="text-text-muted">…</span>;
	if (summary === null) {
		return (
			<span className="flex items-center gap-1.5 text-text-muted">
				<span className="status-dot bg-border-strong" />
				No repo
			</span>
		);
	}
	const dirty = summary.changes > 0;
	return (
		<span className="flex items-center gap-1.5 text-text-secondary">
			<span className={`status-dot ${dirty ? "bg-warning" : "bg-success"}`} />
			{dirty ? `${summary.changes} change${summary.changes === 1 ? "" : "s"}` : "Clean"}
			{summary.behind > 0 && <span className="text-text-muted">↓{summary.behind}</span>}
			{summary.ahead > 0 && <span className="text-text-muted">↑{summary.ahead}</span>}
		</span>
	);
}

export function BranchLabel({ summary }: { summary: GitSummary | null | undefined }) {
	if (!summary) return <span className="text-text-muted">—</span>;
	return (
		<span className="flex min-w-0 items-center gap-1.5 font-mono text-xs text-text-secondary" title={summary.branch}>
			<Symbol name="alt_route" size={13} className="flex-none text-text-muted" />
			<span className="truncate">{summary.detached ? "detached" : summary.branch}</span>
		</span>
	);
}

export interface ProjectItemProps {
	project: Project;
	now: number;
	missing?: boolean;
	onSelect: (project: Project) => void;
	onOpen: (project: Project) => void;
	onOpenTerminal: (project: Project) => void;
	onContextMenu: (project: Project, e: MouseEvent) => void;
	onToggleFavorite?: (project: Project) => void;
}

function handleItemKeys(e: KeyboardEvent, props: ProjectItemProps) {
	if (e.key === "Enter") {
		e.preventDefault();
		if (e.metaKey || e.ctrlKey) props.onOpenTerminal(props.project);
		else if (e.shiftKey) props.onSelect(props.project);
		else props.onOpen(props.project);
	}
}

// ─── List row ────────────────────────────────────────────────────────────────

export const ROW_GRID = "grid grid-cols-[minmax(0,2.3fr)_minmax(0,1.1fr)_minmax(0,1.1fr)_minmax(0,1.5fr)_minmax(0,0.8fr)_96px] gap-4";

export function ProjectRow(props: ProjectItemProps) {
	const { project, now, missing, onSelect, onOpen, onContextMenu } = props;
	const summary = useGitSummary(project.path);
	const stack = projectStack(project);

	return (
		<div
			role="row"
			tabIndex={0}
			data-project-item
			onClick={() => onSelect(project)}
			onKeyDown={(e) => handleItemKeys(e, props)}
			onContextMenu={(e) => onContextMenu(project, e)}
			className={`${ROW_GRID} group cursor-pointer items-center border-b border-hairline px-4 py-3 last:border-b-0 hover:bg-surface-dark focus-visible:bg-surface-dark focus-visible:outline-none ${project.archived ? "opacity-60" : ""}`}
		>
			<div role="cell" className="flex min-w-0 items-center gap-3">
				<span className="size-2 flex-none rounded-full" style={{ backgroundColor: project.color || categoryColor(project.category) || DEFAULT_PROJECT_COLOR }} />
				<span className="min-w-0">
					<span className="flex items-center gap-1.5">
						<span className="truncate font-medium">{project.name}</span>
						{project.favorite && <Symbol name="star" size={13} filled className="flex-none text-warning" />}
					</span>
					<span className="block truncate font-mono text-2xs text-text-muted" title={project.path}>
						{displayPath(project.path)}
					</span>
				</span>
			</div>
			<div role="cell" className="min-w-0">
				<BranchLabel summary={missing ? null : summary} />
			</div>
			<div role="cell">
				<GitStatusLabel summary={summary} missing={missing} />
			</div>
			<div role="cell" className="flex min-w-0 gap-1.5 overflow-hidden">
				{stack.slice(0, 2).map((tech) => (
					<span key={tech} className="chip">
						{tech}
					</span>
				))}
				{stack.length > 2 && <span className="chip">+{stack.length - 2}</span>}
			</div>
			<div role="cell" className="text-text-muted">
				{formatTimeAgo(project.lastOpenedAt, now)}
			</div>
			<div role="cell" className="flex justify-end">
				<button
					onClick={(e) => {
						e.stopPropagation();
						onOpen(project);
					}}
					disabled={missing}
					className="btn-secondary h-7 px-2.5 text-xs opacity-80 group-hover:opacity-100"
				>
					Open
					<kbd className="font-mono text-[10px] text-text-muted">↵</kbd>
				</button>
			</div>
		</div>
	);
}

// ─── Pinned card ─────────────────────────────────────────────────────────────

export function PinnedCard(props: ProjectItemProps) {
	const { project, now, missing, onSelect, onContextMenu, onToggleFavorite } = props;
	const summary = useGitSummary(project.path);
	const color = project.color || categoryColor(project.category) || DEFAULT_PROJECT_COLOR;

	return (
		<div
			tabIndex={0}
			data-project-item
			onClick={() => onSelect(project)}
			onKeyDown={(e) => handleItemKeys(e, props)}
			onContextMenu={(e) => onContextMenu(project, e)}
			className="card group flex cursor-pointer flex-col gap-3.5 p-4 transition-colors hover:border-border-strong focus-visible:border-border-strong focus-visible:outline-none"
		>
			<div className="flex items-center gap-2.5">
				<div className="flex size-7 flex-none items-center justify-center rounded-lg text-xs font-semibold" style={{ backgroundColor: `${color}1F`, color }}>
					{project.name.charAt(0).toUpperCase()}
				</div>
				<div className="min-w-0 flex-1">
					<div className="truncate font-medium">{project.name}</div>
					<div className="truncate font-mono text-2xs text-text-muted">{displayPath(project.path)}</div>
				</div>
				<button
					aria-label="Remove from favorites"
					onClick={(e) => {
						e.stopPropagation();
						onToggleFavorite?.(project);
					}}
					className="flex size-7 items-center justify-center rounded-md text-warning hover:bg-elevated"
				>
					<Symbol name="star" size={15} filled />
				</button>
			</div>
			<div className="flex items-center gap-3 text-xs">
				<BranchLabel summary={missing ? null : summary} />
				<GitStatusLabel summary={summary} missing={missing} />
				<span className="ml-auto whitespace-nowrap text-text-muted">{formatTimeAgo(project.lastOpenedAt, now)}</span>
			</div>
		</div>
	);
}

// ─── Grid card ───────────────────────────────────────────────────────────────

export function ProjectGridCard(props: ProjectItemProps) {
	const { project, now, missing, onSelect, onOpen, onContextMenu } = props;
	const summary = useGitSummary(project.path);
	const color = project.color || categoryColor(project.category) || DEFAULT_PROJECT_COLOR;
	const stack = projectStack(project);

	return (
		<div
			tabIndex={0}
			data-project-item
			onClick={() => onSelect(project)}
			onKeyDown={(e) => handleItemKeys(e, props)}
			onContextMenu={(e) => onContextMenu(project, e)}
			className={`card group flex cursor-pointer flex-col gap-4 p-4 transition-colors hover:border-border-strong focus-visible:border-border-strong focus-visible:outline-none ${project.archived ? "opacity-60" : ""}`}
		>
			<div className="flex items-start gap-2.5">
				<div className="flex size-8 flex-none items-center justify-center rounded-lg text-[13px] font-semibold" style={{ backgroundColor: `${color}1F`, color }}>
					{project.name.charAt(0).toUpperCase()}
				</div>
				<div className="min-w-0 flex-1">
					<div className="flex items-center gap-1.5">
						<span className="truncate font-medium">{project.name}</span>
						{project.favorite && <Symbol name="star" size={13} filled className="flex-none text-warning" />}
					</div>
					<div className="truncate font-mono text-2xs text-text-muted">{displayPath(project.path)}</div>
				</div>
			</div>
			{project.description && <p className="line-clamp-2 text-text-secondary">{project.description}</p>}
			<div className="flex min-h-[22px] flex-wrap gap-1.5">
				{stack.slice(0, 3).map((tech) => (
					<span key={tech} className="chip">
						{tech}
					</span>
				))}
			</div>
			<div className="mt-auto flex items-center gap-3 border-t border-hairline pt-3 text-xs">
				<BranchLabel summary={missing ? null : summary} />
				<GitStatusLabel summary={summary} missing={missing} />
				<span className="ml-auto whitespace-nowrap text-text-muted">{formatTimeAgo(project.lastOpenedAt, now)}</span>
				<button
					onClick={(e) => {
						e.stopPropagation();
						onOpen(project);
					}}
					disabled={missing}
					aria-label={`Open ${project.name}`}
					className="btn-icon size-7"
				>
					<Symbol name="arrow_outward" size={16} />
				</button>
			</div>
		</div>
	);
}
