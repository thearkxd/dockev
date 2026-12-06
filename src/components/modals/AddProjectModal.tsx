import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useProjects } from "../../state/ProjectsContext";
import { settingsStorage } from "../../utils/settingsStorage";
import { getRandomColor } from "../../utils/colorUtils";
import { Modal, Field } from "../ui/Modal";
import { ColorSwatches, Select, TagInput } from "../ui/FormControls";
import { Symbol } from "../ui/Symbol";

interface AddProjectModalProps {
	isOpen: boolean;
	onClose: () => void;
	/** Pre-fills the folder (e.g. from drag & drop). */
	initialPath?: string;
}

function basename(p: string) {
	return p.replace(/[\\/]+$/, "").split(/[\\/]/).pop() ?? "";
}

export function AddProjectModal({ isOpen, onClose, initialPath }: AddProjectModalProps) {
	const { projects, addProject } = useProjects();
	const [name, setName] = useState("");
	const [path, setPath] = useState("");
	const [category, setCategory] = useState("");
	const [defaultIde, setDefaultIde] = useState("");
	const [tags, setTags] = useState<string[]>([]);
	const [color, setColor] = useState("");
	const [description, setDescription] = useState("");
	const [detecting, setDetecting] = useState(false);
	const [nameTouched, setNameTouched] = useState(false);

	const ides = settingsStorage.getAllIDEs();
	const categories = settingsStorage.getCategories();

	useEffect(() => {
		if (!isOpen) return;
		setName("");
		setPath("");
		setCategory("");
		setTags([]);
		setDescription("");
		setNameTouched(false);
		setColor(getRandomColor(projects.map((p) => p.color).filter((c): c is string => !!c)));
		setDefaultIde(settingsStorage.getSettings().defaultIde || ides[0]?.id || "");
		if (initialPath) choosePath(initialPath);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [isOpen, initialPath]);

	/** Sets the folder and pre-fills name, description and tech stack from it. */
	async function choosePath(selected: string) {
		setPath(selected);
		if (!nameTouched) setName(basename(selected));
		const details = await window.dockevProject?.getDetails(selected).catch(() => null);
		if (details?.description) setDescription((d) => d || details.description || "");
		if (!settingsStorage.getSettings().autoTechStackDetection || !window.dockevDetect) return;
		setDetecting(true);
		try {
			const modules = await window.dockevDetect.modules(selected);
			const detected = [...new Set(modules.flatMap((m) => m.techStack))];
			setTags((current) => [...new Set([...current, ...detected])]);
		} catch {
			// detection is best effort
		} finally {
			setDetecting(false);
		}
	}

	const browse = async () => {
		const selected = await window.dockevDialog?.selectFolder().catch(() => null);
		if (selected) choosePath(selected);
	};

	const duplicate = path.trim() && projects.some((p) => p.path.toLowerCase() === path.trim().toLowerCase());
	const canSave = name.trim() && path.trim() && !duplicate;

	const save = () => {
		if (!canSave) return;
		addProject({
			name: name.trim(),
			path: path.trim(),
			category,
			defaultIde,
			tags,
			color: color || undefined,
			description: description.trim() || undefined
		});
		toast.success(`Added ${name.trim()}`);
		onClose();
	};

	return (
		<Modal
			isOpen={isOpen}
			onClose={onClose}
			title="Add project"
			description="Point Dockev at an existing folder on your machine."
			footer={
				<>
					<button className="btn-ghost" onClick={onClose}>
						Cancel
					</button>
					<button className="btn-primary" disabled={!canSave} onClick={save}>
						Add project
					</button>
				</>
			}
		>
			<form
				className="flex flex-col gap-5"
				onSubmit={(e) => {
					e.preventDefault();
					save();
				}}
			>
				<Field label="Folder" htmlFor="add-path" error={duplicate ? "This folder is already in Dockev." : undefined}>
					<div className="flex gap-2">
						<input id="add-path" className="input font-mono text-xs" value={path} onChange={(e) => setPath(e.target.value)} onBlur={() => path && !name && setName(basename(path))} placeholder="Choose a folder…" />
						<button type="button" className="btn-secondary h-9" onClick={browse}>
							<Symbol name="folder_open" size={16} />
							Browse
						</button>
					</div>
				</Field>
				<Field label="Name" htmlFor="add-name">
					<input
						id="add-name"
						className="input"
						value={name}
						onChange={(e) => {
							setName(e.target.value);
							setNameTouched(true);
						}}
						placeholder="e.g. Portfolio"
					/>
				</Field>
				<div className="grid grid-cols-2 gap-4">
					<Field label="Category" htmlFor="add-category">
						<Select id="add-category" value={category} onChange={setCategory} options={[{ value: "", label: "None" }, ...categories.map((c) => ({ value: c.name, label: c.name }))]} />
					</Field>
					<Field label="Open with" htmlFor="add-ide">
						<Select
							id="add-ide"
							value={defaultIde}
							onChange={setDefaultIde}
							options={[...ides.map((ide) => ({ value: ide.id, label: ide.name })), { value: "terminal", label: "Terminal" }]}
						/>
					</Field>
				</div>
				<Field label="Description" htmlFor="add-description" hint="Optional">
					<textarea id="add-description" rows={2} className="input h-auto resize-none py-2" value={description} onChange={(e) => setDescription(e.target.value)} />
				</Field>
				<Field label="Tech stack" hint={detecting ? "Detecting technologies…" : "Press Enter or comma to add"}>
					<TagInput value={tags} onChange={setTags} />
				</Field>
				<Field label="Color">
					<ColorSwatches value={color} onChange={setColor} />
				</Field>
				<button type="submit" hidden />
			</form>
		</Modal>
	);
}
