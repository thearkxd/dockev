import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import type { Project } from "../../types/Project";
import type { MoveProgress } from "../../types/window";
import { ipcErrorMessage } from "../../state/ProjectsContext";
import { Field, Modal } from "../ui/Modal";
import { Symbol } from "../ui/Symbol";
import { confirmDialog } from "../ui/ConfirmDialog";

interface MoveProjectModalProps {
	isOpen: boolean;
	project: Project;
	onClose: () => void;
	onMoveComplete: (newPath: string) => void;
}

function Checkbox({ checked, onChange, label, hint, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint: string; disabled?: boolean }) {
	return (
		<label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border-dark p-3 hover:border-border-strong">
			<input type="checkbox" className="mt-0.5 size-4 accent-[#EDEDEF]" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
			<span>
				<span className="block font-medium">{label}</span>
				<span className="block text-xs text-text-muted">{hint}</span>
			</span>
		</label>
	);
}

export function MoveProjectModal({ isOpen, project, onClose, onMoveComplete }: MoveProjectModalProps) {
	const [destination, setDestination] = useState("");
	const [excludeNodeModules, setExcludeNodeModules] = useState(true);
	const [deleteSource, setDeleteSource] = useState(true);
	const [progress, setProgress] = useState<MoveProgress | null>(null);
	const moving = !!progress && progress.phase !== "error" && progress.phase !== "complete";

	useEffect(() => {
		if (!isOpen) return;
		setDestination("");
		setExcludeNodeModules(true);
		setDeleteSource(true);
		setProgress(null);
	}, [isOpen]);

	const browse = async () => {
		const selected = await window.dockevDialog?.selectFolder().catch(() => null);
		if (selected) setDestination(selected);
	};

	const move = async () => {
		const api = window.dockevProject;
		if (!api || !destination.trim()) return;
		const folderName = project.path.replace(/[\\/]+$/, "").split(/[\\/]/).pop();
		const ok = await confirmDialog({
			title: deleteSource ? "Move project folder?" : "Copy project folder?",
			message: `${project.path}\n→ ${destination.trim()}${destination.includes("\\") ? "\\" : "/"}${folderName}\n\n${
				deleteSource ? "The original folder is deleted after the copy has been verified." : "The original folder is kept."
			}`,
			confirmLabel: deleteSource ? "Move" : "Copy"
		});
		if (!ok) return;

		setProgress({ phase: "preparing" });
		const unsubscribe = api.onMoveProgress(setProgress);
		try {
			const result = await api.moveFolder(project.path, destination.trim(), excludeNodeModules, deleteSource);
			if (result.success && result.newPath) {
				setProgress({ phase: "complete" });
				toast.success(`Moved to ${result.newPath}`);
				onMoveComplete(result.newPath);
				onClose();
			} else {
				setProgress({ phase: "error", error: result.error ?? "Move failed" });
			}
		} catch (error) {
			setProgress({ phase: "error", error: ipcErrorMessage(error) });
		} finally {
			unsubscribe();
		}
	};

	const percent = progress?.totalFiles ? Math.round(((progress.filesProcessed ?? 0) / progress.totalFiles) * 100) : 0;

	return (
		<Modal
			isOpen={isOpen}
			onClose={onClose}
			locked={moving}
			title="Move project folder"
			description="Physically moves the folder on disk and updates Dockev."
			footer={
				<>
					<button className="btn-ghost" onClick={onClose} disabled={moving}>
						Cancel
					</button>
					<button className="btn-primary" onClick={move} disabled={moving || !destination.trim()}>
						{moving ? "Working…" : deleteSource ? "Move folder" : "Copy folder"}
					</button>
				</>
			}
		>
			<div className="flex flex-col gap-5">
				<Field label="Current location">
					<code className="rounded-lg border border-border-dark bg-background-dark px-3 py-2 font-mono text-xs text-text-secondary">{project.path}</code>
				</Field>
				<Field label="Destination folder" htmlFor="move-dest">
					<div className="flex gap-2">
						<input id="move-dest" className="input font-mono text-xs" value={destination} onChange={(e) => setDestination(e.target.value)} disabled={moving} placeholder="Choose where to move it…" />
						<button className="btn-secondary h-9" onClick={browse} disabled={moving}>
							<Symbol name="folder_open" size={16} />
							Browse
						</button>
					</div>
				</Field>
				<div className="flex flex-col gap-2">
					<Checkbox checked={excludeNodeModules} onChange={setExcludeNodeModules} disabled={moving} label="Skip node_modules" hint="Much faster — reinstall dependencies afterwards." />
					<Checkbox checked={deleteSource} onChange={setDeleteSource} disabled={moving} label="Delete the original folder" hint="Only after every file has been copied and verified." />
				</div>
				{progress && (
					<div className="flex flex-col gap-2 rounded-lg border border-border-dark p-3">
						{progress.phase === "error" ? (
							<p className="whitespace-pre-line text-danger">{progress.error}</p>
						) : (
							<>
								<div className="flex justify-between text-xs text-text-secondary">
									<span className="capitalize">{progress.phase}…</span>
									{progress.totalFiles ? (
										<span className="tabular-nums">
											{progress.filesProcessed ?? 0} / {progress.totalFiles}
										</span>
									) : null}
								</div>
								<div className="h-1 overflow-hidden rounded-full bg-elevated">
									<div className="h-full bg-primary transition-[width]" style={{ width: `${progress.phase === "complete" ? 100 : percent}%` }} />
								</div>
								{progress.currentFile && <p className="truncate font-mono text-2xs text-text-muted">{progress.currentFile}</p>}
							</>
						)}
					</div>
				)}
			</div>
		</Modal>
	);
}
