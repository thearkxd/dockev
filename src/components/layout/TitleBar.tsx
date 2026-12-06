import { Link, useNavigate } from "react-router-dom";
import { Symbol } from "../ui/Symbol";
import { modKey } from "../../utils/pathUtils";

interface TitleBarProps {
	/** Breadcrumb trail after the logo, e.g. [{ label: "Projects", to: "/" }, { label: "dockev" }]. */
	crumbs?: Array<{ label: string; to?: string }>;
	/** Full-width command bar (projects page) vs compact search button. */
	wideSearch?: boolean;
}

export const TITLEBAR_HEIGHT = 44;

function openSpotlight() {
	window.dispatchEvent(new CustomEvent("openSpotlight"));
}

export function TitleBar({ crumbs, wideSearch = false }: TitleBarProps) {
	const navigate = useNavigate();
	const win = window.dockevWindow;

	return (
		<header
			className="drag-region fixed inset-x-0 top-0 z-40 flex h-11 items-center gap-3 border-b border-border-dark bg-background-dark/90 pl-4 pr-1 backdrop-blur-md select-none"
			style={{ height: TITLEBAR_HEIGHT }}
		>
			<div className={`flex items-center gap-2.5 min-w-0 ${wideSearch ? "w-[200px]" : ""}`}>
				<Link to="/" className="no-drag flex items-center gap-2.5 rounded-md" aria-label="Dockev home">
					<span className="flex size-5 items-center justify-center rounded-[6px] bg-primary text-on-primary">
						<Symbol name="terminal" size={13} />
					</span>
					{!crumbs?.length && <span className="font-semibold tracking-tight">Dockev</span>}
				</Link>
				{crumbs && crumbs.length > 0 && (
					<nav aria-label="Breadcrumb" className="no-drag flex items-center gap-2 min-w-0">
						{crumbs.map((crumb, i) => (
							<span key={i} className="flex items-center gap-2 min-w-0">
								{i > 0 && <span className="text-border-strong">/</span>}
								{crumb.to ? (
									<Link to={crumb.to} className="text-text-secondary hover:text-text-primary transition-colors truncate">
										{crumb.label}
									</Link>
								) : (
									<span className="font-medium truncate">{crumb.label}</span>
								)}
							</span>
						))}
					</nav>
				)}
			</div>

			{wideSearch ? (
				<button
					onClick={openSpotlight}
					aria-label="Open command palette"
					className="no-drag mx-auto flex h-[30px] w-full max-w-[480px] items-center gap-2.5 rounded-lg border border-border-dark bg-surface-dark px-2.5 text-text-muted hover:border-border-strong transition-colors"
				>
					<Symbol name="search" size={15} />
					<span className="flex-1 text-left">Search projects, run commands…</span>
					<kbd className="kbd">{modKey} K</kbd>
				</button>
			) : (
				<div className="flex-1" />
			)}

			<div className={`no-drag flex items-center ${wideSearch ? "w-[200px] justify-end" : ""}`}>
				{!wideSearch && (
					<button onClick={openSpotlight} aria-label="Open command palette" className="mr-1 flex h-7 items-center gap-2 rounded-lg border border-border-dark bg-surface-dark px-2.5 text-text-muted hover:border-border-strong transition-colors">
						<Symbol name="search" size={14} />
						<kbd className="font-mono text-[11px] text-text-secondary">{modKey} K</kbd>
					</button>
				)}
				<button onClick={() => navigate("/settings")} aria-label="Settings" className="btn-icon size-8">
					<Symbol name="settings" size={17} />
				</button>
				<div className="ml-1 flex text-text-muted">
					<button aria-label="Minimize" onClick={() => win?.minimize()} className="flex h-8 w-10 items-center justify-center rounded-md hover:bg-elevated hover:text-text-primary">
						<Symbol name="remove" size={16} />
					</button>
					<button aria-label="Maximize" onClick={() => win?.maximize()} className="flex h-8 w-10 items-center justify-center rounded-md hover:bg-elevated hover:text-text-primary">
						<Symbol name="crop_square" size={14} />
					</button>
					<button aria-label="Close" onClick={() => win?.close()} className="flex h-8 w-10 items-center justify-center rounded-md hover:bg-danger/80 hover:text-white">
						<Symbol name="close" size={16} />
					</button>
				</div>
			</div>
		</header>
	);
}
