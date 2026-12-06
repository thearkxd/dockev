import { useEffect, useState } from "react";
import type { Project } from "../../../types/Project";
import type { IDE } from "../../../types/Settings";
import type { ProjectDetails, ProjectStats } from "../../../types/window";
import { formatBytes } from "../../../utils/time";
import { IdeIcon } from "../../ui/IdeIcon";
import { Symbol } from "../../ui/Symbol";

export function DevServerCard({
	command,
	envCount,
	blockedReason,
	onRun,
	onConfigure
}: {
	command: string;
	envCount: number;
	blockedReason?: string;
	onRun: () => void;
	onConfigure: () => void;
}) {
	return (
		<section aria-labelledby="dev-heading" className="card flex flex-col gap-3 p-4">
			<div className="flex items-center gap-2">
				<h2 id="dev-heading" className="font-medium">
					Dev server
				</h2>
				<button className="ml-auto text-xs text-text-muted hover:text-text-primary" onClick={onConfigure}>
					Configure
				</button>
			</div>
			<div className="rounded-lg border border-border-dark bg-background-dark px-3 py-2.5 font-mono text-[11.5px] text-text-secondary">
				<span className="text-text-muted">$ </span>
				{command}
				{envCount > 0 && (
					<div className="mt-1 text-2xs text-text-muted">
						+ {envCount} environment variable{envCount === 1 ? "" : "s"}
					</div>
				)}
			</div>
			{blockedReason && (
				<p className="flex items-start gap-1.5 text-xs text-warning">
					<Symbol name="warning" size={14} className="mt-px" />
					{blockedReason}
				</p>
			)}
			<button className="btn-secondary w-full" onClick={onRun}>
				<Symbol name="play_arrow" size={17} />
				Run in terminal
			</button>
		</section>
	);
}

export function OpenWithCard({ ides, defaultId, onOpen }: { ides: IDE[]; defaultId: string; onOpen: (ideId: string) => void }) {
	return (
		<section aria-labelledby="openwith-heading" className="card p-2">
			<h2 id="openwith-heading" className="section-label mx-2 mb-1.5 mt-2">
				Open with
			</h2>
			{ides.length === 0 && <p className="px-2 pb-2 text-text-muted">No IDEs configured. Add one in Settings.</p>}
			{ides.map((ide, i) => (
				<button key={ide.id} onClick={() => onOpen(ide.id)} className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2 text-left hover:bg-elevated">
					<span className="flex w-5 justify-center">
						<IdeIcon id={ide.id} name={ide.name} size={15} />
					</span>
					<span className="flex-1 truncate">{ide.name}</span>
					{ide.id === defaultId ? <span className="text-2xs text-text-muted">default</span> : i < 9 && <kbd className="kbd">{i + 1}</kbd>}
				</button>
			))}
			<button onClick={() => onOpen("terminal")} className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2 text-left hover:bg-elevated">
				<span className="flex w-5 justify-center text-text-secondary">
					<Symbol name="terminal" size={16} />
				</span>
				<span className="flex-1">Terminal</span>
				<kbd className="kbd">T</kbd>
			</button>
		</section>
	);
}

export function DetailsCard({ details, stats }: { details: ProjectDetails | null | undefined; stats: ProjectStats | null | undefined }) {
	const rows: Array<[string, string | undefined]> = [
		["Language", stats?.language],
		["Package manager", details?.packageManager],
		["License", details?.license],
		["Author", details?.author],
		["Size", stats ? `${formatBytes(stats.size)}${stats.partial ? "+" : ""}` : undefined],
		["Files", stats ? `${stats.fileCount.toLocaleString()}${stats.partial ? "+" : ""}` : undefined],
		["Created", stats?.created ? new Date(stats.created).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : undefined]
	];
	const visible = rows.filter(([, v]) => v);
	return (
		<section aria-labelledby="details-heading" className="card flex flex-col gap-2.5 p-4">
			<h2 id="details-heading" className="section-label mb-0.5">
				Details
			</h2>
			{stats === undefined && <p className="text-text-muted">Scanning…</p>}
			{visible.map(([label, value]) => (
				<div key={label} className="flex justify-between gap-3">
					<span className="text-text-muted">{label}</span>
					<span className="truncate font-mono text-xs">{value}</span>
				</div>
			))}
			{stats && <p className="text-2xs text-text-muted">Size excludes node_modules, .git and build output.</p>}
		</section>
	);
}

export function NotesCard({ project, onSave }: { project: Project; onSave: (notes: string) => void }) {
	const [value, setValue] = useState(project.notes ?? "");
	useEffect(() => setValue(project.notes ?? ""), [project.id, project.notes]);
	return (
		<section aria-labelledby="notes-heading" className="card flex flex-col gap-2 p-4">
			<label id="notes-heading" htmlFor="project-notes" className="section-label">
				Notes
			</label>
			<textarea
				id="project-notes"
				rows={3}
				value={value}
				onChange={(e) => setValue(e.target.value)}
				onBlur={() => value !== (project.notes ?? "") && onSave(value)}
				placeholder="TODOs, credentials location, how to run…"
				className="resize-y bg-transparent text-[13px] leading-relaxed text-text-primary outline-none placeholder:text-text-muted"
			/>
		</section>
	);
}
