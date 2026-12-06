import { useState, type ReactNode } from "react";
import { Symbol } from "../ui/Symbol";

interface WidgetLayoutProps {
	children: ReactNode;
	searchQuery: string;
	onSearchChange: (query: string) => void;
	onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
}

export function WidgetLayout({ children, searchQuery, onSearchChange, onKeyDown }: WidgetLayoutProps) {
	const [pinned, setPinned] = useState(false);

	const togglePin = () => {
		const next = !pinned;
		setPinned(next);
		window.dockevWindow?.widget.setPinned(next);
	};

	return (
		<div className="flex h-screen w-full flex-col overflow-hidden rounded-xl border border-white/5 bg-black/40 text-[13px] shadow-2xl backdrop-blur-2xl">
			<div className={`flex h-10 flex-none items-center gap-1 border-b border-white/5 bg-white/5 px-2 ${pinned ? "" : "drag-region"}`}>
				<label className="no-drag flex h-7 flex-1 items-center gap-2 rounded-md px-2 text-text-muted focus-within:bg-white/10">
					<Symbol name="search" size={14} />
					<input
						value={searchQuery}
						onChange={(e) => onSearchChange(e.target.value)}
						onKeyDown={onKeyDown}
						placeholder="Search projects…"
						aria-label="Search projects"
						className="w-full bg-transparent text-xs text-text-primary outline-none placeholder:text-text-muted"
					/>
				</label>
				<div className="no-drag flex items-center gap-0.5">
					<button aria-label="Open Dockev" title="Open Dockev" className="btn-icon size-7" onClick={() => window.dockevWindow?.widget.openDashboard()}>
						<Symbol name="grid_view" size={15} />
					</button>
					<button
						aria-label={pinned ? "Unpin" : "Pin on top"}
						aria-pressed={pinned}
						title={pinned ? "Unpin" : "Pin on top (locks position)"}
						className={`btn-icon size-7 ${pinned ? "bg-elevated text-text-primary" : ""}`}
						onClick={togglePin}
					>
						<Symbol name="keep" size={15} filled={pinned} />
					</button>
					<button aria-label="Hide widget" title="Hide (Alt+D)" className="btn-icon size-7" onClick={() => window.dockevWindow?.widget.toggle()}>
						<Symbol name="close" size={15} />
					</button>
				</div>
			</div>
			<div className="custom-scrollbar flex-1 overflow-auto p-1.5">{children}</div>
		</div>
	);
}
