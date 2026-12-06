import { useEffect, useState } from "react";
import type { IDE } from "../../types/Settings";
import { createId } from "../../utils/storage";
import { Field, Modal } from "../ui/Modal";
import { Symbol } from "../ui/Symbol";

interface AddIDEModalProps {
	isOpen: boolean;
	onClose: () => void;
	onSave: (ide: IDE) => void;
	editingIDE?: IDE | null;
}

export function AddIDEModal({ isOpen, onClose, onSave, editingIDE }: AddIDEModalProps) {
	const [name, setName] = useState("");
	const [command, setCommand] = useState("");

	useEffect(() => {
		if (!isOpen) return;
		setName(editingIDE?.name ?? "");
		setCommand(editingIDE?.command ?? "");
	}, [isOpen, editingIDE]);

	const canSave = name.trim() && command.trim();
	const save = () => {
		if (!canSave) return;
		onSave({ ...editingIDE, id: editingIDE?.id ?? createId(), name: name.trim(), command: command.trim() });
		onClose();
	};

	return (
		<Modal
			isOpen={isOpen}
			onClose={onClose}
			title={editingIDE ? "Edit IDE" : "Add IDE"}
			width={480}
			footer={
				<>
					<button className="btn-ghost" onClick={onClose}>
						Cancel
					</button>
					<button className="btn-primary" disabled={!canSave} onClick={save}>
						{editingIDE ? "Save" : "Add IDE"}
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
				<Field label="Name" htmlFor="ide-name">
					<input id="ide-name" autoFocus className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Visual Studio Code" />
				</Field>
				<Field label="Command or executable path" htmlFor="ide-command" hint="A command on PATH (code, cursor, idea) or the full path to the executable. The project folder is passed as the argument.">
					<div className="flex gap-2">
						<input id="ide-command" className="input font-mono text-xs" value={command} onChange={(e) => setCommand(e.target.value)} placeholder="code" />
					</div>
				</Field>
				<button type="submit" hidden />
			</form>
			<p className="mt-4 flex items-center gap-1.5 text-2xs text-text-muted">
				<Symbol name="info" size={13} />
				Paths with spaces are fine — no quotes needed.
			</p>
		</Modal>
	);
}
