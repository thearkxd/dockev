import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import type { GitStatus } from "../../../types/window";
import { ipcErrorMessage } from "../../../state/ProjectsContext";
import { refreshGitSummaries } from "../../../hooks/useGitSummary";
import { STATUS_STYLE } from "../../modals/ViewAllChangesModal";
import { confirmDialog } from "../../ui/ConfirmDialog";
import { Symbol } from "../../ui/Symbol";

const PREVIEW = 8;

interface ChangesCardProps {
	path: string;
	git: GitStatus | null | undefined;
	onViewAll: (file?: string) => void;
	onRefresh: () => void;
}

/** Shown when git status is unavailable: either not a repo, or a repo git refuses to read. */
function NoRepo({ path, onRefresh }: { path: string; onRefresh: () => void }) {
	const [state, setState] = useState<"repo" | "none" | "unsafe" | undefined>(undefined);
	useEffect(() => {
		window.dockevWindow?.git.diagnose(path).then(setState).catch(() => setState("none"));
	}, [path]);

	const trust = async () => {
		const ok = await confirmDialog({
			title: "Trust this folder in git?",
			message: `Git won't read this repository because the folder belongs to a different Windows user (common after reinstalling Windows or on external drives).\n\nThis runs:\ngit config --global --add safe.directory ${path.replace(/\\/g, "/")}`,
			confirmLabel: "Trust folder"
		});
		if (!ok) return;
		try {
			await window.dockevWindow?.git.trustDirectory(path);
			toast.success("Folder trusted");
			refreshGitSummaries();
			onRefresh();
		} catch (error) {
			toast.error(ipcErrorMessage(error));
		}
	};

	if (state === "unsafe") {
		return (
			<section className="card flex flex-wrap items-center gap-3 px-4 py-3">
				<Symbol name="gpp_maybe" size={18} className="text-warning" />
				<div className="min-w-0 flex-1">
					<p className="font-medium">Git refuses to read this repository</p>
					<p className="text-xs text-text-muted">The folder is owned by another user (“dubious ownership”).</p>
				</div>
				<button className="btn-secondary h-8" onClick={trust}>
					Trust folder…
				</button>
			</section>
		);
	}
	return (
		<section className="card flex items-center gap-3 px-4 py-3.5 text-text-muted">
			<Symbol name="commit" size={18} />
			{state === undefined ? "Checking git…" : "Not a git repository"}
		</section>
	);
}

export function ChangesCard({ path, git, onViewAll, onRefresh }: ChangesCardProps) {
	if (git === undefined) {
		return <section className="card h-[132px] animate-pulse" aria-label="Loading git status" />;
	}
	if (git === null) return <NoRepo path={path} onRefresh={onRefresh} />;

	const count = git.files.length;
	return (
		<section aria-labelledby="changes-heading" className="card overflow-hidden">
			<div className="flex items-center gap-2.5 border-b border-border-dark px-4 py-3">
				<h2 id="changes-heading" className="font-medium">
					Changes
				</h2>
				<span className={`rounded-full px-1.5 py-px text-2xs ${count ? "bg-warning/10 text-warning" : "bg-success/10 text-success"}`}>{count || "Clean"}</span>
				{(git.ahead > 0 || git.behind > 0) && (
					<span className="font-mono text-2xs text-text-muted">
						{git.ahead > 0 && `↑${git.ahead} `}
						{git.behind > 0 && `↓${git.behind}`}
					</span>
				)}
				<span className="ml-auto truncate text-xs text-text-muted" title={git.lastCommit}>
					{git.hasCommits ? (
						<>
							“{git.lastCommit}” · {git.lastCommitTime}
						</>
					) : (
						"No commits yet"
					)}
				</span>
				<button aria-label="Refresh git status" onClick={onRefresh} className="btn-icon size-7 flex-none">
					<Symbol name="refresh" size={16} />
				</button>
			</div>
			{count === 0 ? (
				<p className="px-4 py-3.5 text-text-muted">Working tree clean.</p>
			) : (
				<>
					{git.files.slice(0, PREVIEW).map((file) => {
						const style = STATUS_STYLE[file.status];
						return (
							<button
								key={file.name}
								onClick={() => onViewAll(file.name)}
								className="flex w-full items-center gap-3 border-b border-hairline px-4 py-2 text-left last:border-b-0 hover:bg-elevated/50"
							>
								<span className={`w-3 font-mono text-[11px] font-medium ${style.className}`}>{style.code}</span>
								<span className="flex-1 truncate font-mono text-xs text-text-primary/90">{file.name}</span>
								{file.staged && <span className="text-2xs text-text-muted">staged</span>}
							</button>
						);
					})}
					<div className="px-4 py-2.5">
						<button className="text-xs text-text-secondary hover:text-text-primary" onClick={() => onViewAll()}>
							{count > PREVIEW ? `View all ${count} changes →` : "View diffs →"}
						</button>
					</div>
				</>
			)}
		</section>
	);
}
