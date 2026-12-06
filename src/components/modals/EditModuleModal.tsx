import { useEffect, useState } from "react";
import type { Module } from "../../types/Module";
import { settingsStorage } from "../../utils/settingsStorage";
import { Field, Modal } from "../ui/Modal";
import { Select, TagInput } from "../ui/FormControls";

interface EditModuleModalProps {
	isOpen: boolean;
	module: Module | null;
	onClose: () => void;
	onSave: (updatedModule: Module) => void;
}

export function EditModuleModal({ isOpen, module, onClose, onSave }: EditModuleModalProps) {
	const [name, setName] = useState("");
	const [path, setPath] = useState("");
	const [techStack, setTechStack] = useState<string[]>([]);
	const [defaultIde, setDefaultIde] = useState("");
	const [devServerCommand, setDevServerCommand] = useState("");
	const ides = settingsStorage.getAllIDEs();

	useEffect(() => {
		if (!isOpen || !module) return;
		setName(module.name);
		setPath(module.path);
		setTechStack(module.techStack);
		setDefaultIde(module.defaultIde);
		setDevServerCommand(module.devServerCommand ?? "");
	}, [isOpen, module]);

	if (!module) return null;
	const canSave = name.trim() && path.trim();

	const save = () => {
		if (!canSave) return;
		onSave({ ...module, name: name.trim(), path: path.trim(), techStack, defaultIde, devServerCommand: devServerCommand.trim() || undefined });
		onClose();
	};

	return (
		<Modal
			isOpen={isOpen}
			onClose={onClose}
			title="Edit module"
			footer={
				<>
					<button className="btn-ghost" onClick={onClose}>
						Cancel
					</button>
					<button className="btn-primary" disabled={!canSave} onClick={save}>
						Save
					</button>
				</>
			}
		>
			<div className="flex flex-col gap-5">
				<div className="grid grid-cols-2 gap-4">
					<Field label="Name" htmlFor="mod-name">
						<input id="mod-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
					</Field>
					<Field label="Path" htmlFor="mod-path" hint="Relative to the project folder.">
						<input id="mod-path" className="input font-mono text-xs" value={path} onChange={(e) => setPath(e.target.value)} />
					</Field>
				</div>
				<Field label="Open with" htmlFor="mod-ide">
					<Select id="mod-ide" value={defaultIde} onChange={setDefaultIde} options={[{ value: "", label: "Same as project" }, ...ides.map((i) => ({ value: i.id, label: i.name }))]} />
				</Field>
				<Field label="Dev server command" htmlFor="mod-dev" hint="Leave empty to use the package manager's dev script.">
					<input id="mod-dev" className="input font-mono text-xs" value={devServerCommand} onChange={(e) => setDevServerCommand(e.target.value)} placeholder="npm run dev" />
				</Field>
				<Field label="Tech stack">
					<TagInput value={techStack} onChange={setTechStack} />
				</Field>
			</div>
		</Modal>
	);
}
