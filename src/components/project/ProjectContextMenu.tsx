import { useEffect, useLayoutEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import type { Project } from "../../types/Project";
import { useProjects } from "../../state/ProjectsContext";
import { settingsStorage } from "../../utils/settingsStorage";
import { getRemoteWebUrl } from "../../utils/gitUtils";
import { Symbol } from "../ui/Symbol";
import { IdeIcon } from "../ui/IdeIcon";
import { confirmDialog } from "../ui/ConfirmDialog";

interface ProjectContextMenuProps {
	project: Project;
	position: { x: number; y: number };
	onClose: () => void;
	onEdit: (project: Project) => void;
}

function Item({ icon, label, hint, danger, onClick, children }: { icon: React.ReactNode; label: string; hint?: string; danger?: boolean; onClick?: () => void; children?: React.ReactNode }) {
	return (
		<button
			role="menuitem"
			onClick={onClick}
			className={`flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left transition-colors ${danger ? "text-danger hover:bg-danger/10" : "text-text-primary hover:bg-elevated-hover"}`}
		>
			<span className={`flex w-4 justify-center ${danger ? "" : "text-text-secondary"}`}>{icon}</span>
			<span className="flex-1 truncate">{label}</span>
			{hint && <span className="text-2xs text-text-muted">{hint}</span>}
			{children}
		</button>
	);
}

const Divider = () => <div className="my-1 h-px bg-border-dark" />;

export function ProjectContextMenu({ project, position, onClose, onEdit }: ProjectContextMenuProps) {
	const { openProject, toggleFavorite, setArchived, deleteProject } = useProjects();
	const menuRef = useRef<HTMLDivElement>(null);
	const [submenu, setSubmenu] = useState(false);
	const [remote, setRemote] = useState<string | null>(null);
	const ides = settingsStorage.getAllIDEs();

	useEffect(() => {
		window.dockevWindow?.git.getRemoteUrl(project.path).then(setRemote).catch(() => undefined);
	}, [project.path]);

	useEffect(() => {
		const onDown = (e: MouseEvent) => {
			if (menuRef.current && !menuRef.current.contains(e.target as Node)) onClose();
		};
		const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
		document.addEventListener("mousedown", onDown);
		document.addEventListener("keydown", onKey);
		window.addEventListener("blur", onClose);
		return () => {
			document.removeEventListener("mousedown", onDown);
			document.removeEventListener("keydown", onKey);
			window.removeEventListener("blur", onClose);
		};
	}, [onClose]);

	useLayoutEffect(() => {
		const menu = menuRef.current;
		if (!menu) return;
		const rect = menu.getBoundingClientRect();
		if (rect.right > window.innerWidth) menu.style.left = `${window.innerWidth - rect.width - 8}px`;
		if (rect.bottom > window.innerHeight) menu.style.top = `${window.innerHeight - rect.height - 8}px`;
	}, [position]);

	const run = (fn: () => unknown) => () => {
		onClose();
		fn();
	};
	const web = getRemoteWebUrl(remote);

	return (
		<div
			ref={menuRef}
			role="menu"
			className="fixed z-[1000] w-[228px] rounded-xl border border-border-strong bg-elevated p-1 shadow-popover"
			style={{ left: position.x, top: position.y }}
			onClick={(e) => e.stopPropagation()}
			onContextMenu={(e) => e.preventDefault()}
		>
			<Item icon={<Symbol name="open_in_new" size={16} />} label="Open" hint="↵" onClick={run(() => openProject(project))} />
			<div className="relative" onMouseEnter={() => setSubmenu(true)} onMouseLeave={() => setSubmenu(false)}>
				<Item icon={<Symbol name="code" size={16} />} label="Open with" onClick={() => setSubmenu((s) => !s)}>
					<Symbol name="chevron_right" size={16} className="text-text-muted" />
				</Item>
				{submenu && (
					<div role="menu" className="absolute left-full top-0 ml-1 w-[200px] rounded-xl border border-border-strong bg-elevated p-1 shadow-popover">
						{ides.length === 0 && <div className="px-2 py-1.5 text-text-muted">No IDEs configured</div>}
						{ides.map((ide) => (
							<Item key={ide.id} icon={<IdeIcon id={ide.id} name={ide.name} size={14} />} label={ide.name} onClick={run(() => openProject(project, { ideId: ide.id }))} />
						))}
					</div>
				)}
			</div>
			<Item icon={<Symbol name="terminal" size={16} />} label="Open terminal" onClick={run(() => openProject(project, { ideId: "terminal" }))} />
			<Item
				icon={<Symbol name="folder_open" size={16} />}
				label="Reveal in folder"
				onClick={run(() => window.dockevShell?.openFolder(project.path).catch(() => toast.error("Could not open the folder")))}
			/>
			<Item
				icon={<Symbol name="content_copy" size={16} />}
				label="Copy path"
				onClick={run(() => navigator.clipboard.writeText(project.path).then(() => toast.success("Path copied")))}
			/>
			{web && <Item icon={<Symbol name="link" size={16} />} label={`Open on ${web.label}`} onClick={run(() => window.dockevWindow?.openExternal(web.url))} />}
			<Divider />
			<Item
				icon={<Symbol name="star" size={16} filled={project.favorite} />}
				label={project.favorite ? "Remove from favorites" : "Add to favorites"}
				onClick={run(() => toggleFavorite(project.id))}
			/>
			<Item icon={<Symbol name="edit" size={16} />} label="Edit details" onClick={run(() => onEdit(project))} />
			<Item
				icon={<Symbol name={project.archived ? "unarchive" : "inventory_2"} size={16} />}
				label={project.archived ? "Restore from archive" : "Archive"}
				onClick={run(() => {
					setArchived(project.id, !project.archived);
					toast.success(project.archived ? `Restored ${project.name}` : `Archived ${project.name}`);
				})}
			/>
			<Divider />
			<Item
				icon={<Symbol name="delete" size={16} />}
				label="Remove from Dockev"
				danger
				onClick={run(async () => {
					const ok = await confirmDialog({
						title: `Remove “${project.name}”?`,
						message: "The project is removed from Dockev. Files on disk are not touched.",
						confirmLabel: "Remove",
						danger: true
					});
					if (ok) deleteProject(project.id);
				})}
			/>
		</div>
	);
}
