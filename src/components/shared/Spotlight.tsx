import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Project } from "../../types/Project";
import { useProjects } from "../../state/ProjectsContext";
import { displayPath, modKey } from "../../utils/pathUtils";
import { formatTimeAgo } from "../../utils/time";
import { categoryColor } from "../project/ProjectCard";
import { DEFAULT_PROJECT_COLOR } from "../../utils/colorUtils";
import { Symbol } from "../ui/Symbol";
import { useNow } from "../../hooks/useNow";

interface SpotlightProps {
	isOpen: boolean;
	onClose: () => void;
}

type Item = { kind: "project"; project: Project; score: number } | { kind: "command"; id: string; label: string; icon: string; run: () => void };

/** Simple ranking: prefix > word start > substring > subsequence. */
function score(text: string, query: string): number {
	const t = text.toLowerCase();
	if (t.startsWith(query)) return 100;
	if (new RegExp(`[\\s/\\\\_.-]${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(t)) return 70;
	if (t.includes(query)) return 50;
	let i = 0;
	for (const ch of t) if (ch === query[i]) i++;
	return i === query.length ? 20 : 0;
}

function projectScore(project: Project, query: string): number {
	const fields: Array<[string, number]> = [
		[project.name, 1],
		[project.tags.join(" "), 0.6],
		[project.category, 0.5],
		[(project.modules ?? []).map((m) => `${m.name} ${m.techStack.join(" ")}`).join(" "), 0.5],
		[project.path, 0.4]
	];
	return Math.max(...fields.map(([text, weight]) => score(text, query) * weight));
}

export function Spotlight({ isOpen, onClose }: SpotlightProps) {
	const { projects, openProject } = useProjects();
	const now = useNow();
	const navigate = useNavigate();
	const [query, setQuery] = useState("");
	const [selected, setSelected] = useState(0);
	const inputRef = useRef<HTMLInputElement>(null);
	const listRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (isOpen) {
			setQuery("");
			setSelected(0);
			requestAnimationFrame(() => inputRef.current?.focus());
		}
	}, [isOpen]);

	const commands: Item[] = useMemo(
		() => [
			{ kind: "command", id: "add", label: "Add project…", icon: "add", run: () => navigate("/", { state: { addProject: true } }) },
			{ kind: "command", id: "projects", label: "Go to projects", icon: "grid_view", run: () => navigate("/") },
			{ kind: "command", id: "settings", label: "Open settings", icon: "settings", run: () => navigate("/settings") },
			{ kind: "command", id: "widget", label: "Toggle desktop widget", icon: "widgets", run: () => window.dockevWindow?.widget.toggle() }
		],
		[navigate]
	);

	const items: Item[] = useMemo(() => {
		const q = query.trim().toLowerCase();
		const live = projects.filter((p) => !p.archived);
		if (!q) {
			const recent = [...live].sort((a, b) => (b.lastOpenedAt ?? 0) - (a.lastOpenedAt ?? 0)).slice(0, 6);
			return [...recent.map((project) => ({ kind: "project" as const, project, score: 0 })), ...commands];
		}
		const matches = projects
			.map((project) => ({ kind: "project" as const, project, score: projectScore(project, q) - (project.archived ? 30 : 0) }))
			.filter((m) => m.score > 0)
			.sort((a, b) => b.score - a.score || (b.project.lastOpenedAt ?? 0) - (a.project.lastOpenedAt ?? 0))
			.slice(0, 20);
		const cmds = commands.filter((c) => c.kind === "command" && score(c.label, q) > 0);
		return [...matches, ...cmds];
	}, [query, projects, commands]);

	useEffect(() => {
		listRef.current?.querySelector<HTMLElement>(`[data-index="${selected}"]`)?.scrollIntoView({ block: "nearest" });
	}, [selected]);

	const activate = (item: Item | undefined, mode: "open" | "details" | "terminal" = "open") => {
		if (!item) return;
		onClose();
		if (item.kind === "command") return item.run();
		if (mode === "details") navigate(`/project/${item.project.id}`);
		else openProject(item.project, mode === "terminal" ? { ideId: "terminal" } : undefined);
	};

	const onKeyDown = (e: React.KeyboardEvent) => {
		if (e.key === "Escape") onClose();
		else if (e.key === "ArrowDown") {
			e.preventDefault();
			setSelected((s) => Math.min(items.length - 1, s + 1));
		} else if (e.key === "ArrowUp") {
			e.preventDefault();
			setSelected((s) => Math.max(0, s - 1));
		} else if (e.key === "Enter") {
			e.preventDefault();
			activate(items[selected], e.shiftKey ? "details" : e.metaKey || e.ctrlKey ? "terminal" : "open");
		}
	};

	if (!isOpen) return null;
	const firstCommand = items.findIndex((i) => i.kind === "command");

	return (
		<div className="fixed inset-0 z-[90] flex items-start justify-center px-6 pt-[14vh]" onKeyDown={onKeyDown}>
			<div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
			<div role="dialog" aria-modal="true" aria-label="Command palette" className="relative w-full max-w-[600px] overflow-hidden rounded-2xl border border-border-strong bg-surface-dark shadow-popover" style={{ animation: "fadeInSlide 0.12s ease-out" }}>
				<div className="flex items-center gap-3 border-b border-border-dark px-4">
					<Symbol name="search" size={18} className="text-text-muted" />
					<input
						ref={inputRef}
						value={query}
						onChange={(e) => {
							setQuery(e.target.value);
							setSelected(0);
						}}
						placeholder="Search projects, tags, modules or commands…"
						aria-label="Search"
						className="h-12 flex-1 bg-transparent text-[15px] text-text-primary outline-none placeholder:text-text-muted"
					/>
					<kbd className="kbd">Esc</kbd>
				</div>

				<div ref={listRef} role="listbox" className="custom-scrollbar max-h-[380px] overflow-y-auto p-1.5">
					{items.length === 0 && <p className="px-3 py-8 text-center text-text-muted">No results for “{query}”</p>}
					{items.map((item, index) => (
						<div key={item.kind === "project" ? item.project.id : item.id}>
							{index === 0 && item.kind === "project" && <div className="section-label px-2.5 pb-1 pt-1.5">{query ? "Projects" : "Recent"}</div>}
							{index === firstCommand && <div className="section-label px-2.5 pb-1 pt-2.5">Commands</div>}
							<button
								data-index={index}
								role="option"
								aria-selected={index === selected}
								onMouseMove={() => setSelected(index)}
								onClick={(e) => activate(item, e.shiftKey ? "details" : "open")}
								className={`flex h-11 w-full items-center gap-3 rounded-lg px-2.5 text-left ${index === selected ? "bg-elevated" : ""}`}
							>
								{item.kind === "project" ? (
									<>
										<span className="size-2 flex-none rounded-full" style={{ backgroundColor: item.project.color || categoryColor(item.project.category) || DEFAULT_PROJECT_COLOR }} />
										<span className="min-w-0 flex-1">
											<span className="block truncate font-medium">
												{item.project.name}
												{item.project.archived && <span className="ml-2 text-2xs text-text-muted">archived</span>}
											</span>
											<span className="block truncate font-mono text-2xs text-text-muted">{displayPath(item.project.path)}</span>
										</span>
										<span className="text-2xs text-text-muted">{formatTimeAgo(item.project.lastOpenedAt, now, "")}</span>
									</>
								) : (
									<>
										<span className="flex w-2 justify-center text-text-secondary">
											<Symbol name={item.icon} size={16} />
										</span>
										<span className="flex-1">{item.label}</span>
									</>
								)}
							</button>
						</div>
					))}
				</div>

				<div className="flex gap-4 border-t border-border-dark px-4 py-2 text-2xs text-text-muted">
					<span>
						<kbd className="kbd">↵</kbd> open
					</span>
					<span>
						<kbd className="kbd">⇧ ↵</kbd> details
					</span>
					<span>
						<kbd className="kbd">{modKey} ↵</kbd> terminal
					</span>
				</div>
			</div>
		</div>
	);
}
