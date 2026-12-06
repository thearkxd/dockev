import { useEffect, useState } from "react";
import type { Project } from "../../types/Project";
import type { GitFileStatus, GitStatus } from "../../types/window";
import { Symbol } from "../ui/Symbol";

interface ViewAllChangesModalProps {
	isOpen: boolean;
	project: Project;
	onClose: () => void;
	/** Pre-select a file. */
	initialFile?: string;
}

export const STATUS_STYLE: Record<GitFileStatus, { code: string; className: string }> = {
	modified: { code: "M", className: "text-warning" },
	added: { code: "A", className: "text-success" },
	untracked: { code: "U", className: "text-success" },
	deleted: { code: "D", className: "text-danger" },
	renamed: { code: "R", className: "text-info" },
	conflicted: { code: "!", className: "text-danger" }
};

function DiffView({ text }: { text: string }) {
	const lines = text.split("\n");
	return (
		<div className="min-w-max font-mono text-[12px] leading-[1.6]">
			{lines.map((line, i) => {
				let cls = "text-text-secondary";
				if (line.startsWith("@@")) cls = "text-info bg-info/5";
				else if (/^(diff --git|index |--- |\+\+\+ |new file|deleted file|similarity|rename )/.test(line)) cls = "text-text-muted";
				else if (line.startsWith("+")) cls = "text-success bg-success/[0.07]";
				else if (line.startsWith("-")) cls = "text-danger bg-danger/[0.07]";
				return (
					<div key={i} className={`whitespace-pre px-4 ${cls}`}>
						{line || " "}
					</div>
				);
			})}
		</div>
	);
}

export function ViewAllChangesModal({ isOpen, project, onClose, initialFile }: ViewAllChangesModalProps) {
	const [status, setStatus] = useState<GitStatus | null | undefined>(undefined);
	const [selected, setSelected] = useState<string | null>(null);
	const [diff, setDiff] = useState<string | null | undefined>(undefined);

	useEffect(() => {
		if (!isOpen) return;
		setStatus(undefined);
		window.dockevWindow?.git
			.getStatus(project.path)
			.then((s) => {
				setStatus(s);
				setSelected(initialFile ?? s?.files[0]?.name ?? null);
			})
			.catch(() => setStatus(null));
	}, [isOpen, project.path, initialFile]);

	useEffect(() => {
		if (!isOpen || !selected) return;
		setDiff(undefined);
		window.dockevWindow?.git
			.getDiff(project.path, selected)
			.then(setDiff)
			.catch(() => setDiff("Error loading diff"));
	}, [isOpen, selected, project.path]);

	useEffect(() => {
		if (!isOpen) return;
		const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [isOpen, onClose]);

	if (!isOpen) return null;

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center p-6">
			<div className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
			<div role="dialog" aria-modal="true" aria-labelledby="changes-title" className="relative flex h-[86vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-border-strong bg-surface-dark shadow-popover">
				<div className="flex items-center gap-4 border-b border-border-dark px-5 py-3.5">
					<h2 id="changes-title" className="text-[15px] font-semibold">
						Changes
					</h2>
					{status && (
						<span className="flex items-center gap-3 text-text-muted">
							<span className="flex items-center gap-1.5 font-mono text-xs">
								<Symbol name="alt_route" size={14} />
								{status.branch}
							</span>
							<span>
								{status.files.length} file{status.files.length === 1 ? "" : "s"}
							</span>
						</span>
					)}
					<button aria-label="Close" onClick={onClose} className="btn-icon ml-auto size-7">
						<Symbol name="close" size={18} />
					</button>
				</div>
				<div className="flex min-h-0 flex-1">
					<div className="custom-scrollbar w-80 flex-none overflow-y-auto border-r border-border-dark py-1">
						{status === undefined && <p className="p-4 text-text-muted">Loading…</p>}
						{status === null && <p className="p-4 text-text-muted">Not a git repository.</p>}
						{status && status.files.length === 0 && <p className="p-4 text-text-muted">Working tree clean.</p>}
						{status?.files.map((file) => {
							const style = STATUS_STYLE[file.status];
							return (
								<button
									key={file.name}
									onClick={() => setSelected(file.name)}
									title={`${file.status}${file.staged ? " (staged)" : ""}`}
									className={`flex w-full items-center gap-2.5 px-4 py-1.5 text-left transition-colors ${selected === file.name ? "bg-elevated text-text-primary" : "text-text-secondary hover:bg-elevated/60"}`}
								>
									<span className={`w-3 flex-none font-mono text-[11px] font-medium ${style.className}`}>{style.code}</span>
									<span className="truncate font-mono text-xs" dir="rtl">
										{file.name}
									</span>
								</button>
							);
						})}
					</div>
					<div className="custom-scrollbar min-w-0 flex-1 overflow-auto bg-background-dark py-2">
						{!selected ? (
							<p className="p-6 text-text-muted">Select a file to see its diff.</p>
						) : diff === undefined ? (
							<p className="p-6 text-text-muted">Loading diff…</p>
						) : diff ? (
							<DiffView text={diff} />
						) : (
							<p className="p-6 text-text-muted">No textual changes.</p>
						)}
					</div>
				</div>
			</div>
		</div>
	);
}
