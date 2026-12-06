import { useEffect, useState } from "react";
import type { Project } from "../../types/Project";
import { Modal } from "../ui/Modal";
import { Symbol } from "../ui/Symbol";

interface ManageTechStackModalProps {
	isOpen: boolean;
	project: Project;
	onClose: () => void;
	onSave: (updates: Partial<Project>) => void;
}

const SUGGESTIONS = ["React", "Next.js", "Vue", "Svelte", "Angular", "TypeScript", "Node.js", "Electron", "Tailwind CSS", "Python", "Django", "Go", "Rust", "Flutter", ".NET", "Java", "Kotlin", "PHP", "Ruby", "Swift", "Docker", "PostgreSQL", "MongoDB", "Redis"];

type Item = { name: string; version: string };

export function ManageTechStackModal({ isOpen, project, onClose, onSave }: ManageTechStackModalProps) {
	const [items, setItems] = useState<Item[]>([]);
	const [draft, setDraft] = useState("");

	useEffect(() => {
		if (!isOpen) return;
		const versions = project.config?.techStackVersions ?? {};
		setItems(project.tags.map((name) => ({ name, version: versions[name] ?? "" })));
		setDraft("");
	}, [isOpen, project]);

	const has = (name: string) => items.some((i) => i.name.toLowerCase() === name.toLowerCase());
	const add = (name: string) => {
		const n = name.trim();
		if (n && !has(n)) setItems([...items, { name: n, version: "" }]);
		setDraft("");
	};

	// Tech stacks from modules are shown for reference; they're managed on the module itself.
	const moduleTech = [...new Set((project.modules ?? []).flatMap((m) => m.techStack))].filter((t) => !has(t));

	const save = () => {
		const versions = Object.fromEntries(items.filter((i) => i.version.trim()).map((i) => [i.name, i.version.trim()]));
		onSave({ tags: items.map((i) => i.name), config: { ...project.config, techStackVersions: Object.keys(versions).length ? versions : undefined } });
		onClose();
	};

	return (
		<Modal
			isOpen={isOpen}
			onClose={onClose}
			title="Tech stack"
			description="Shown on the project card and used for search."
			width={560}
			footer={
				<>
					<button className="btn-ghost" onClick={onClose}>
						Cancel
					</button>
					<button className="btn-primary" onClick={save}>
						Save
					</button>
				</>
			}
		>
			<div className="flex flex-col gap-4">
				<div className="flex gap-2">
					<input
						className="input"
						value={draft}
						onChange={(e) => setDraft(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === "Enter") {
								e.preventDefault();
								add(draft);
							}
						}}
						placeholder="Add a technology and press Enter"
						aria-label="Add technology"
					/>
					<button className="btn-secondary h-9" disabled={!draft.trim()} onClick={() => add(draft)}>
						Add
					</button>
				</div>

				{items.length === 0 ? (
					<p className="rounded-lg border border-dashed border-border-dark px-4 py-4 text-center text-text-muted">No technologies yet.</p>
				) : (
					<div className="flex flex-col divide-y divide-hairline rounded-lg border border-border-dark">
						{items.map((item, i) => (
							<div key={item.name} className="flex items-center gap-3 px-3 py-1.5">
								<span className="flex-1 truncate">{item.name}</span>
								<input
									aria-label={`${item.name} version`}
									className="h-7 w-28 rounded-md border border-transparent bg-transparent px-2 font-mono text-xs text-text-secondary outline-none placeholder:text-text-muted hover:border-border-dark focus:border-border-strong"
									value={item.version}
									placeholder="version"
									onChange={(e) => setItems(items.map((it, j) => (j === i ? { ...it, version: e.target.value } : it)))}
								/>
								<button aria-label={`Remove ${item.name}`} className="btn-icon size-7" onClick={() => setItems(items.filter((_, j) => j !== i))}>
									<Symbol name="close" size={15} />
								</button>
							</div>
						))}
					</div>
				)}

				{moduleTech.length > 0 && (
					<div className="flex flex-col gap-2">
						<span className="section-label">From modules</span>
						<div className="flex flex-wrap gap-1.5">
							{moduleTech.map((t) => (
								<button key={t} className="chip hover:border-border-strong" onClick={() => add(t)}>
									+ {t}
								</button>
							))}
						</div>
					</div>
				)}

				<div className="flex flex-col gap-2">
					<span className="section-label">Suggestions</span>
					<div className="flex flex-wrap gap-1.5">
						{SUGGESTIONS.filter((s) => !has(s)).map((s) => (
							<button key={s} className="chip hover:border-border-strong hover:text-text-primary" onClick={() => add(s)}>
								+ {s}
							</button>
						))}
					</div>
				</div>
			</div>
		</Modal>
	);
}
