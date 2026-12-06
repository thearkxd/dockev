import { useEffect, useState } from "react";
import type { Project } from "../../types/Project";
import { settingsStorage } from "../../utils/settingsStorage";
import { Field, Modal } from "../ui/Modal";
import { ColorSwatches, Select, TagInput } from "../ui/FormControls";
import { Symbol } from "../ui/Symbol";

interface ProjectConfigModalProps {
	isOpen: boolean;
	project: Project;
	onClose: () => void;
	onSave: (updates: Partial<Project>) => void;
}

type Tab = "general" | "run";
const ENV_KEY = /^[A-Za-z_][A-Za-z0-9_]*$/;

export function ProjectConfigModal({ isOpen, project, onClose, onSave }: ProjectConfigModalProps) {
	const [tab, setTab] = useState<Tab>("general");
	const [name, setName] = useState(project.name);
	const [path, setPath] = useState(project.path);
	const [category, setCategory] = useState(project.category);
	const [defaultIde, setDefaultIde] = useState(project.defaultIde);
	const [tags, setTags] = useState<string[]>(project.tags);
	const [color, setColor] = useState(project.color || "");
	const [description, setDescription] = useState(project.description || "");
	const [devServerCommand, setDevServerCommand] = useState(project.config?.devServerCommand || "");
	const [envVars, setEnvVars] = useState<Array<{ key: string; value: string }>>([]);

	const categories = settingsStorage.getCategories();
	const ides = settingsStorage.getAllIDEs();

	useEffect(() => {
		if (!isOpen) return;
		setTab("general");
		setName(project.name);
		setPath(project.path);
		setCategory(project.category);
		setDefaultIde(project.defaultIde || settingsStorage.getSettings().defaultIde);
		setTags(project.tags);
		setColor(project.color || "");
		setDescription(project.description || "");
		setDevServerCommand(project.config?.devServerCommand || "");
		setEnvVars(Object.entries(project.config?.environmentVariables ?? {}).map(([key, value]) => ({ key, value })));
	}, [isOpen, project]);

	const invalidEnv = envVars.some((e) => e.key && !ENV_KEY.test(e.key));
	const canSave = name.trim() && path.trim() && !invalidEnv;

	const save = () => {
		if (!canSave) return;
		const env = Object.fromEntries(envVars.filter((e) => e.key.trim()).map((e) => [e.key.trim(), e.value]));
		onSave({
			name: name.trim(),
			path: path.trim(),
			category,
			defaultIde,
			tags,
			color: color || undefined,
			description: description.trim() || undefined,
			// Keep the rest of the config (e.g. tech stack versions) intact.
			config: {
				...project.config,
				devServerCommand: devServerCommand.trim() || undefined,
				environmentVariables: Object.keys(env).length ? env : undefined
			}
		});
		onClose();
	};

	const browse = async () => {
		const selected = await window.dockevDialog?.selectFolder().catch(() => null);
		if (selected) setPath(selected);
	};

	return (
		<Modal
			isOpen={isOpen}
			onClose={onClose}
			title="Edit project"
			width={600}
			footer={
				<>
					<button className="btn-ghost" onClick={onClose}>
						Cancel
					</button>
					<button className="btn-primary" disabled={!canSave} onClick={save}>
						Save changes
					</button>
				</>
			}
		>
			<div role="tablist" className="-mt-1 mb-5 flex gap-1 border-b border-border-dark">
				{(
					[
						["general", "General"],
						["run", "Dev server & environment"]
					] as const
				).map(([id, label]) => (
					<button
						key={id}
						role="tab"
						aria-selected={tab === id}
						onClick={() => setTab(id)}
						className={`-mb-px border-b px-2.5 pb-2.5 transition-colors ${tab === id ? "border-text-primary text-text-primary" : "border-transparent text-text-muted hover:text-text-primary"}`}
					>
						{label}
					</button>
				))}
			</div>

			{tab === "general" ? (
				<div className="flex flex-col gap-5">
					<Field label="Name" htmlFor="cfg-name">
						<input id="cfg-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
					</Field>
					<Field label="Folder" htmlFor="cfg-path" hint="Change this if the folder was moved or renamed.">
						<div className="flex gap-2">
							<input id="cfg-path" className="input font-mono text-xs" value={path} onChange={(e) => setPath(e.target.value)} />
							<button type="button" className="btn-secondary h-9" onClick={browse}>
								<Symbol name="folder_open" size={16} />
								Browse
							</button>
						</div>
					</Field>
					<div className="grid grid-cols-2 gap-4">
						<Field label="Category" htmlFor="cfg-category">
							<Select id="cfg-category" value={category} onChange={setCategory} options={[{ value: "", label: "None" }, ...categories.map((c) => ({ value: c.name, label: c.name }))]} />
						</Field>
						<Field label="Open with" htmlFor="cfg-ide">
							<Select id="cfg-ide" value={defaultIde} onChange={setDefaultIde} options={[...ides.map((ide) => ({ value: ide.id, label: ide.name })), { value: "terminal", label: "Terminal" }]} />
						</Field>
					</div>
					<Field label="Description" htmlFor="cfg-description">
						<textarea id="cfg-description" rows={2} className="input h-auto resize-none py-2" value={description} onChange={(e) => setDescription(e.target.value)} />
					</Field>
					<Field label="Tech stack">
						<TagInput value={tags} onChange={setTags} />
					</Field>
					<Field label="Color">
						<ColorSwatches value={color} onChange={setColor} />
					</Field>
				</div>
			) : (
				<div className="flex flex-col gap-5">
					<Field label="Dev server command" htmlFor="cfg-dev" hint="Leave empty to use the detected package manager's dev script (e.g. npm run dev).">
						<input id="cfg-dev" className="input font-mono text-xs" value={devServerCommand} onChange={(e) => setDevServerCommand(e.target.value)} placeholder="npm run dev" />
					</Field>
					<Field label="Environment variables" error={invalidEnv ? "Names may only contain letters, digits and _ and cannot start with a digit." : undefined}>
						<div className="flex flex-col gap-2">
							{envVars.map((env, i) => (
								<div key={i} className="flex gap-2">
									<input
										aria-label="Variable name"
										className="input w-[40%] font-mono text-xs"
										value={env.key}
										placeholder="NAME"
										onChange={(e) => setEnvVars(envVars.map((v, j) => (j === i ? { ...v, key: e.target.value } : v)))}
									/>
									<input
										aria-label="Variable value"
										className="input font-mono text-xs"
										value={env.value}
										placeholder="value"
										onChange={(e) => setEnvVars(envVars.map((v, j) => (j === i ? { ...v, value: e.target.value } : v)))}
									/>
									<button aria-label="Remove variable" className="btn-icon h-9 w-9 flex-none" onClick={() => setEnvVars(envVars.filter((_, j) => j !== i))}>
										<Symbol name="close" size={16} />
									</button>
								</div>
							))}
							<button className="btn-secondary self-start" onClick={() => setEnvVars([...envVars, { key: "", value: "" }])}>
								<Symbol name="add" size={16} />
								Add variable
							</button>
						</div>
					</Field>
				</div>
			)}
		</Modal>
	);
}
