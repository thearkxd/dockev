import { useState } from "react";
import toast from "react-hot-toast";
import type { Module } from "../../../types/Module";
import type { DetectedModule } from "../../../types/window";
import { createId } from "../../../utils/storage";
import { Symbol } from "../../ui/Symbol";

interface ModulesSectionProps {
	projectPath: string;
	modules: Module[];
	defaultIde: string;
	onChange: (modules: Module[]) => void;
	onOpen: (module: Module) => void;
	onRunDev: (module: Module) => void;
	onEdit: (module: Module) => void;
	onMerge: () => void;
}

export function ModulesSection({ projectPath, modules, defaultIde, onChange, onOpen, onRunDev, onEdit, onMerge }: ModulesSectionProps) {
	const [detecting, setDetecting] = useState(false);
	const [suggestions, setSuggestions] = useState<DetectedModule[]>([]);

	const detect = async () => {
		if (!window.dockevDetect) return;
		setDetecting(true);
		try {
			const found = await window.dockevDetect.modules(projectPath);
			const known = new Set(modules.map((m) => m.path.toLowerCase()));
			const fresh = found.filter((d) => !known.has(d.path.toLowerCase()));
			setSuggestions(fresh);
			if (fresh.length === 0) toast("No new modules found");
		} catch {
			toast.error("Module detection failed");
		} finally {
			setDetecting(false);
		}
	};

	const add = (detected: DetectedModule) => {
		onChange([...modules, { id: createId(), name: detected.name, path: detected.path, techStack: detected.techStack, defaultIde }]);
		setSuggestions((s) => s.filter((m) => m.path !== detected.path));
	};

	return (
		<section aria-labelledby="modules-heading" className="flex flex-col gap-2.5">
			<div className="flex items-center gap-2">
				<h2 id="modules-heading" className="font-medium">
					Modules
				</h2>
				<span className="text-text-muted">{modules.length || ""}</span>
				<div className="ml-auto flex gap-1.5">
					{modules.length > 1 && (
						<button className="btn-ghost h-7 px-2 text-xs" onClick={onMerge}>
							Merge
						</button>
					)}
					<button className="btn-secondary h-7 px-2.5 text-xs" onClick={detect} disabled={detecting}>
						{detecting ? "Detecting…" : "Detect modules"}
					</button>
				</div>
			</div>

			{modules.length === 0 && suggestions.length === 0 && (
				<p className="rounded-xl border border-dashed border-border-dark px-4 py-4 text-text-muted">
					Sub-projects (e.g. <span className="font-mono text-xs">frontend/</span>, <span className="font-mono text-xs">api/</span>) get their own open & run buttons. Use “Detect modules” to find them.
				</p>
			)}

			{modules.length > 0 && (
				<div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-2.5">
					{modules.map((module) => (
						<div key={module.id} className="group flex items-center gap-3 rounded-xl border border-border-dark p-3.5 hover:border-border-strong">
							<div className="min-w-0 flex-1">
								<div className="truncate font-medium">{module.name}</div>
								<div className="truncate font-mono text-2xs text-text-muted">
									{module.path} · {module.techStack.slice(0, 3).join(" · ") || "—"}
								</div>
							</div>
							<div className="flex gap-0.5 opacity-60 transition-opacity group-hover:opacity-100">
								<button aria-label={`Open ${module.name}`} title="Open in IDE" className="btn-icon size-7" onClick={() => onOpen(module)}>
									<Symbol name="code" size={16} />
								</button>
								<button aria-label={`Run dev server for ${module.name}`} title="Run dev server" className="btn-icon size-7" onClick={() => onRunDev(module)}>
									<Symbol name="play_arrow" size={17} />
								</button>
								<button aria-label={`Edit ${module.name}`} title="Edit" className="btn-icon size-7" onClick={() => onEdit(module)}>
									<Symbol name="edit" size={15} />
								</button>
								<button
									aria-label={`Remove ${module.name}`}
									title="Remove"
									className="btn-icon size-7 hover:text-danger"
									onClick={() => onChange(modules.filter((m) => m.id !== module.id))}
								>
									<Symbol name="close" size={16} />
								</button>
							</div>
						</div>
					))}
				</div>
			)}

			{suggestions.length > 0 && (
				<div className="flex flex-col gap-2 rounded-xl border border-dashed border-border-strong p-3">
					<p className="text-xs text-text-muted">Detected — click to add</p>
					<div className="flex flex-wrap gap-2">
						{suggestions.map((s) => (
							<button key={s.path} onClick={() => add(s)} className="flex items-center gap-2 rounded-lg border border-border-dark px-3 py-2 text-left hover:border-border-strong hover:bg-elevated/50">
								<Symbol name="add" size={15} className="text-text-muted" />
								<span>
									<span className="block font-medium">{s.name}</span>
									<span className="block font-mono text-2xs text-text-muted">{s.techStack.join(" · ")}</span>
								</span>
							</button>
						))}
					</div>
				</div>
			)}
		</section>
	);
}
