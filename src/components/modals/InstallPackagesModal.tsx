import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import type { PackageManager } from "../../types/Settings";
import { settingsStorage } from "../../utils/settingsStorage";
import { ipcErrorMessage } from "../../state/ProjectsContext";
import { Modal } from "../ui/Modal";

interface InstallPackagesModalProps {
	isOpen: boolean;
	projectPath: string;
	moduleName?: string;
	modulePath?: string;
	/** Package manager detected from the lockfile, if any. */
	detectedPackageManager?: PackageManager;
	onClose: () => void;
	onInstalled: () => void;
}

const MANAGERS: PackageManager[] = ["npm", "pnpm", "yarn", "bun"];

export function InstallPackagesModal({ isOpen, projectPath, moduleName, modulePath, detectedPackageManager, onClose, onInstalled }: InstallPackagesModalProps) {
	const [pm, setPm] = useState<PackageManager>("npm");
	const [state, setState] = useState<"idle" | "running" | "failed">("idle");
	const [output, setOutput] = useState("");
	const [error, setError] = useState("");
	const logRef = useRef<HTMLPreElement>(null);

	useEffect(() => {
		if (!isOpen) return;
		setPm(detectedPackageManager ?? settingsStorage.getSettings().defaultPackageManager ?? "npm");
		setState("idle");
		setOutput("");
		setError("");
	}, [isOpen, detectedPackageManager]);

	useEffect(() => {
		if (state !== "running") return;
		return window.dockevProject?.onInstallOutput((chunk) => setOutput((o) => (o + chunk).slice(-40_000)));
	}, [state]);

	useEffect(() => {
		logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
	}, [output]);

	const install = async () => {
		if (!window.dockevProject) return;
		setState("running");
		setOutput("");
		setError("");
		try {
			const result = await window.dockevProject.installPackages(projectPath, pm, modulePath);
			if (result.success) {
				toast.success(`Dependencies installed${moduleName ? ` for ${moduleName}` : ""}`);
				onInstalled();
				onClose();
			} else {
				setError(result.error ?? "Install failed");
				setState("failed");
			}
		} catch (err) {
			setError(ipcErrorMessage(err));
			setState("failed");
		}
	};

	const running = state === "running";

	return (
		<Modal
			isOpen={isOpen}
			onClose={onClose}
			locked={running}
			width={600}
			title={moduleName ? `Install dependencies — ${moduleName}` : "Install dependencies"}
			description="node_modules is missing. Dockev runs the install and shows its output here."
			footer={
				<>
					<button className="btn-ghost" onClick={onClose} disabled={running}>
						{state === "failed" ? "Close" : "Cancel"}
					</button>
					<button className="btn-primary" onClick={install} disabled={running}>
						{running ? "Installing…" : state === "failed" ? "Retry" : `Run ${pm} install`}
					</button>
				</>
			}
		>
			<div className="flex flex-col gap-4">
				<div role="radiogroup" aria-label="Package manager" className="grid grid-cols-4 gap-2">
					{MANAGERS.map((m) => (
						<button
							key={m}
							role="radio"
							aria-checked={pm === m}
							disabled={running}
							onClick={() => setPm(m)}
							className={`flex h-10 items-center justify-center gap-1.5 rounded-lg border font-mono text-xs transition-colors ${
								pm === m ? "border-text-primary bg-elevated text-text-primary" : "border-border-dark text-text-secondary hover:border-border-strong"
							}`}
						>
							{m}
							{detectedPackageManager === m && <span className="text-[10px] text-text-muted">lockfile</span>}
						</button>
					))}
				</div>
				{(running || output || error) && (
					<pre ref={logRef} className="custom-scrollbar max-h-64 overflow-auto whitespace-pre-wrap rounded-lg border border-border-dark bg-background-dark p-3 font-mono text-[11px] leading-relaxed text-text-secondary">
						{output || (running ? `$ ${pm} install\n` : "")}
						{error && <span className="text-danger">{`\n${error}`}</span>}
					</pre>
				)}
			</div>
		</Modal>
	);
}
