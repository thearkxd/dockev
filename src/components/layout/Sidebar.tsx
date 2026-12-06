import { useMemo } from "react";
import { Link } from "react-router-dom";
import type { Project } from "../../types/Project";
import { settingsStorage } from "../../utils/settingsStorage";
import { Symbol } from "../ui/Symbol";

export type LibraryView = { kind: "all" } | { kind: "favorites" } | { kind: "recent" } | { kind: "archived" } | { kind: "category"; name: string };

export function viewKey(view: LibraryView) {
	return view.kind === "category" ? `category:${view.name}` : view.kind;
}

interface SidebarProps {
	projects: Project[];
	view: LibraryView;
	onViewChange: (view: LibraryView) => void;
}

function NavItem({ active, icon, dot, label, count, onClick }: { active: boolean; icon?: string; dot?: string; label: string; count?: number; onClick: () => void }) {
	return (
		<button
			onClick={onClick}
			aria-current={active ? "page" : undefined}
			className={`flex h-8 w-full items-center gap-2.5 rounded-[7px] px-2.5 text-left transition-colors ${
				active ? "bg-elevated text-text-primary" : "text-text-secondary hover:bg-surface-dark hover:text-text-primary"
			}`}
		>
			{dot ? <span className="mx-[3.5px] size-2 rounded-full flex-none" style={{ backgroundColor: dot }} /> : <Symbol name={icon ?? "folder"} size={16} />}
			<span className="flex-1 truncate">{label}</span>
			{count !== undefined && count > 0 && <span className="text-xs text-text-muted tabular-nums">{count}</span>}
		</button>
	);
}

export function Sidebar({ projects, view, onViewChange }: SidebarProps) {
	const categories = settingsStorage.getCategories();
	const active = viewKey(view);

	const counts = useMemo(() => {
		const live = projects.filter((p) => !p.archived);
		const byCategory: Record<string, number> = {};
		for (const p of live) byCategory[p.category] = (byCategory[p.category] ?? 0) + 1;
		return {
			all: live.length,
			favorites: live.filter((p) => p.favorite).length,
			archived: projects.length - live.length,
			byCategory
		};
	}, [projects]);

	return (
		<nav aria-label="Library" className="flex w-[232px] flex-none flex-col gap-0.5 border-r border-border-dark px-2.5 py-4">
			<NavItem active={active === "all"} icon="grid_view" label="All projects" count={counts.all} onClick={() => onViewChange({ kind: "all" })} />
			<NavItem active={active === "favorites"} icon="star" label="Favorites" count={counts.favorites} onClick={() => onViewChange({ kind: "favorites" })} />
			<NavItem active={active === "recent"} icon="schedule" label="Recent" onClick={() => onViewChange({ kind: "recent" })} />

			<div className="section-label mx-2.5 mb-1.5 mt-5">Categories</div>
			{categories.map((category) => (
				<NavItem
					key={category.id}
					active={active === `category:${category.name}`}
					dot={category.color}
					label={category.name}
					count={counts.byCategory[category.name]}
					onClick={() => onViewChange({ kind: "category", name: category.name })}
				/>
			))}

			<div className="flex-1" />
			<NavItem active={active === "archived"} icon="inventory_2" label="Archived" count={counts.archived} onClick={() => onViewChange({ kind: "archived" })} />
			<Link to="/settings" className="flex h-8 w-full items-center gap-2.5 rounded-[7px] px-2.5 text-text-secondary transition-colors hover:bg-surface-dark hover:text-text-primary">
				<Symbol name="settings" size={16} />
				<span>Settings</span>
			</Link>
		</nav>
	);
}
