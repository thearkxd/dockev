import { useEffect, useState } from "react";
import type { Module } from "../../types/Module";
import { Field, Modal } from "../ui/Modal";
import { Select } from "../ui/FormControls";

interface MergeModulesModalProps {
	isOpen: boolean;
	modules: Module[];
	onClose: () => void;
	onMerge: (sourceModuleId: string, targetModuleId: string) => void;
}

export function MergeModulesModal({ isOpen, modules, onClose, onMerge }: MergeModulesModalProps) {
	const [source, setSource] = useState("");
	const [target, setTarget] = useState("");

	useEffect(() => {
		if (!isOpen) return;
		setSource(modules[1]?.id ?? "");
		setTarget(modules[0]?.id ?? "");
	}, [isOpen, modules]);

	const options = modules.map((m) => ({ value: m.id, label: `${m.name} — ${m.path}` }));
	const canMerge = source && target && source !== target;

	return (
		<Modal
			isOpen={isOpen}
			onClose={onClose}
			title="Merge modules"
			description="The tech stack of the first module is added to the second; the first module is then removed."
			footer={
				<>
					<button className="btn-ghost" onClick={onClose}>
						Cancel
					</button>
					<button
						className="btn-primary"
						disabled={!canMerge}
						onClick={() => {
							onMerge(source, target);
							onClose();
						}}
					>
						Merge
					</button>
				</>
			}
		>
			<div className="flex flex-col gap-5">
				<Field label="Merge this module" htmlFor="merge-src">
					<Select id="merge-src" value={source} onChange={setSource} options={options} />
				</Field>
				<Field label="Into" htmlFor="merge-dst" error={source && source === target ? "Choose two different modules." : undefined}>
					<Select id="merge-dst" value={target} onChange={setTarget} options={options} />
				</Field>
			</div>
		</Modal>
	);
}
