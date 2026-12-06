import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import type { Project } from "../../../types/Project";
import type { GitStatus, ProjectDetails } from "../../../types/window";
import { resolveIde } from "../../../utils/ideUtils";
import { getRemoteWebUrl } from "../../../utils/gitUtils";
import { displayPath } from "../../../utils/pathUtils";
import { formatTimeAgo } from "../../../utils/time";
import { categoryColor } from "../ProjectCard";
import { Symbol } from "../../ui/Symbol";

interface DetailHeaderProps {
	project: Project;
	details: ProjectDetails | null | undefined;
	git: GitStatus | null | undefined;
	remote: string | null;
	now: number;
	missing: boolean;
	onOpen: () => void;
	onOpenTerminal: () => void;
	onEdit: () => void;
	onManageStack: () => void;
	onMove: () => void;
	onToggleFavorite: () => void;
	onToggleArchive: () => void;
	onRemove: () => void;
}

function MoreMenu({ items }: { items: Array<{ icon: string; label: string; onClick: () => void; danger?: boolean } | "divider"> }) {
	const [open, setOpen] = useState(false);
	const ref = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (!open) return;
		const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
		document.addEventListener("mousedown", close);
		return () => document.removeEventListener("mousedown", close);
	}, [open]);
	return (
		<div className="relative" ref={ref}>
			<button aria-label="More actions" aria-haspopup="menu" aria-expanded={open} className="btn-secondary w-9 px-0" onClick={() => setOpen(!open)}>
				<Symbol name="more_horiz" size={18} />
			</button>
			{open && (
				<div role="menu" className="absolute right-0 top-full z-30 mt-1 w-52 rounded-xl border border-border-strong bg-elevated p-1 shadow-popover">
					{items.map((item, i) =>
						item === "divider" ? (
							<div key={i} className="my-1 h-px bg-border-dark" />
						) : (
							<button
								key={item.label}
								role="menuitem"
								onClick={() => {
									setOpen(false);
									item.onClick();
								}}
								className={`flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left ${item.danger ? "text-danger hover:bg-danger/10" : "hover:bg-elevated-hover"}`}
							>
								<Symbol name={item.icon} size={16} className={item.danger ? "" : "text-text-secondary"} />
								{item.label}
							</button>
						)
					)}
				</div>
			)}
		</div>
	);
}

export function DetailHeader(props: DetailHeaderProps) {
	const { project, details, git, remote, now, missing } = props;
	const ide = project.defaultIde === "terminal" ? { id: "terminal", name: "Terminal", command: "" } : resolveIde(project.defaultIde);
	const web = getRemoteWebUrl(remote);
	const color = categoryColor(project.category);
	const description = project.description || details?.description;

	return (
		<div className="flex flex-wrap items-end gap-6">
			<div className="flex min-w-0 flex-[1_1_420px] flex-col gap-2.5">
				<div className="flex items-center gap-2 text-xs text-text-secondary">
					{project.category && (
						<span className="flex items-center gap-2">
							<span className="size-2 rounded-full" style={{ backgroundColor: color ?? "#55555C" }} />
							{project.category}
						</span>
					)}
					{project.archived && <span className="chip">Archived</span>}
				</div>
				<div className="flex items-center gap-2">
					<h1 className="truncate text-[32px] font-semibold leading-tight tracking-[-0.025em]">{project.name}</h1>
					<button
						aria-label={project.favorite ? "Remove from favorites" : "Add to favorites"}
						aria-pressed={!!project.favorite}
						onClick={props.onToggleFavorite}
						className={`flex size-8 items-center justify-center rounded-lg hover:bg-elevated ${project.favorite ? "text-warning" : "text-text-muted"}`}
					>
						<Symbol name="star" size={18} filled={project.favorite} />
					</button>
				</div>
				{description && <p className="max-w-2xl text-sm text-text-secondary">{description}</p>}
				<div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-text-muted">
					<button
						className="hover:text-text-primary"
						title={`${project.path} — click to copy`}
						onClick={() => navigator.clipboard.writeText(project.path).then(() => toast.success("Path copied"))}
					>
						{displayPath(project.path)}
					</button>
					{git && <span>{git.detached ? "detached HEAD" : git.branch}</span>}
					{details?.version && <span>v{details.version}</span>}
					<span>Opened {formatTimeAgo(project.lastOpenedAt, now, "never").toLowerCase()}</span>
				</div>
			</div>

			<div className="flex flex-wrap gap-2">
				<button aria-label="Open terminal" title="Open terminal" className="btn-secondary w-9 px-0" onClick={props.onOpenTerminal} disabled={missing}>
					<Symbol name="terminal" size={17} />
				</button>
				<button
					aria-label="Reveal in folder"
					title="Reveal in folder"
					className="btn-secondary w-9 px-0"
					disabled={missing}
					onClick={() => window.dockevShell?.openFolder(project.path).catch(() => toast.error("Could not open the folder"))}
				>
					<Symbol name="folder_open" size={17} />
				</button>
				{web && (
					<button aria-label={`Open on ${web.label}`} title={`Open on ${web.label}`} className="btn-secondary w-9 px-0" onClick={() => window.dockevWindow?.openExternal(web.url)}>
						<Symbol name="link" size={17} />
					</button>
				)}
				<MoreMenu
					items={[
						{ icon: "edit", label: "Edit project", onClick: props.onEdit },
						{ icon: "layers", label: "Manage tech stack", onClick: props.onManageStack },
						{ icon: "drive_file_move", label: "Move folder…", onClick: props.onMove },
						"divider",
						{ icon: project.archived ? "unarchive" : "inventory_2", label: project.archived ? "Restore from archive" : "Archive", onClick: props.onToggleArchive },
						{ icon: "delete", label: "Remove from Dockev", onClick: props.onRemove, danger: true }
					]}
				/>
				<button className="btn-primary h-9 px-3.5" onClick={props.onOpen} disabled={missing}>
					Open in {ide.name}
					<kbd className="font-mono text-[11px] opacity-50">↵</kbd>
				</button>
			</div>
		</div>
	);
}
