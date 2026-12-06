import { useEffect, useState } from "react";
import type { Category } from "../../types/Category";
import { createId } from "../../utils/storage";
import { Field, Modal } from "../ui/Modal";
import { ColorSwatches } from "../ui/FormControls";
import { Symbol } from "../ui/Symbol";

interface CategoryModalProps {
	isOpen: boolean;
	category: Category | null;
	onClose: () => void;
	onSave: (category: Category) => void;
	existingCategories: Category[];
}

const ICONS = ["language", "smartphone", "database", "science", "work", "code", "folder", "dns", "terminal", "extension", "widgets", "school", "sports_esports", "brush"];

export function CategoryModal({ isOpen, category, onClose, onSave, existingCategories }: CategoryModalProps) {
	const [name, setName] = useState("");
	const [icon, setIcon] = useState("folder");
	const [color, setColor] = useState("#6E9BFF");

	useEffect(() => {
		if (!isOpen) return;
		setName(category?.name ?? "");
		setIcon(category?.icon ?? "folder");
		setColor(category?.color ?? "#6E9BFF");
	}, [isOpen, category]);

	const duplicate = existingCategories.some((c) => c.id !== category?.id && c.name.toLowerCase() === name.trim().toLowerCase());
	const canSave = name.trim() && !duplicate;

	const save = () => {
		if (!canSave) return;
		onSave({ id: category?.id ?? createId(), name: name.trim(), icon, color });
		onClose();
	};

	return (
		<Modal
			isOpen={isOpen}
			onClose={onClose}
			title={category ? "Edit category" : "New category"}
			width={460}
			footer={
				<>
					<button className="btn-ghost" onClick={onClose}>
						Cancel
					</button>
					<button className="btn-primary" disabled={!canSave} onClick={save}>
						{category ? "Save" : "Create"}
					</button>
				</>
			}
		>
			<div className="flex flex-col gap-5">
				<Field label="Name" htmlFor="cat-name" error={duplicate ? "A category with this name already exists." : undefined}>
					<input id="cat-name" autoFocus className="input" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()} />
				</Field>
				<Field label="Icon">
					<div role="radiogroup" aria-label="Icon" className="grid grid-cols-7 gap-1.5">
						{ICONS.map((i) => (
							<button
								key={i}
								role="radio"
								aria-checked={icon === i}
								aria-label={i}
								onClick={() => setIcon(i)}
								className={`flex h-9 items-center justify-center rounded-lg border ${icon === i ? "border-text-primary bg-elevated text-text-primary" : "border-border-dark text-text-secondary hover:border-border-strong"}`}
							>
								<Symbol name={i} size={17} />
							</button>
						))}
					</div>
				</Field>
				<Field label="Color">
					<ColorSwatches value={color} onChange={setColor} />
				</Field>
			</div>
		</Modal>
	);
}
