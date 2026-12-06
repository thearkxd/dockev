import { useState, type KeyboardEvent } from "react";
import { DEFAULT_COLOR_PALETTE } from "../../utils/colorUtils";
import { Symbol } from "./Symbol";

export function ColorSwatches({ value, onChange }: { value: string; onChange: (color: string) => void }) {
	return (
		<div className="flex flex-wrap items-center gap-1.5">
			{DEFAULT_COLOR_PALETTE.map((color) => (
				<button
					key={color}
					type="button"
					aria-label={`Color ${color}`}
					aria-pressed={value.toLowerCase() === color.toLowerCase()}
					onClick={() => onChange(color)}
					className={`size-6 rounded-full transition-transform hover:scale-110 ${value.toLowerCase() === color.toLowerCase() ? "ring-2 ring-text-primary ring-offset-2 ring-offset-surface-dark" : ""}`}
					style={{ backgroundColor: color }}
				/>
			))}
			<label className="relative ml-1 flex size-6 cursor-pointer items-center justify-center rounded-full border border-dashed border-border-strong text-text-muted hover:text-text-primary" title="Custom color">
				<Symbol name="colorize" size={13} />
				<input type="color" value={value || "#6366F1"} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
			</label>
		</div>
	);
}

export function TagInput({ value, onChange, placeholder = "Add a technology…" }: { value: string[]; onChange: (tags: string[]) => void; placeholder?: string }) {
	const [input, setInput] = useState("");
	const add = () => {
		const tag = input.trim().replace(/,$/, "");
		if (tag && !value.some((t) => t.toLowerCase() === tag.toLowerCase())) onChange([...value, tag]);
		setInput("");
	};
	const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
		if (e.key === "Enter" || e.key === ",") {
			e.preventDefault();
			add();
		} else if (e.key === "Backspace" && !input && value.length) {
			onChange(value.slice(0, -1));
		}
	};
	return (
		<div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-lg border border-border-dark bg-background-dark px-2 py-1.5 focus-within:border-border-strong">
			{value.map((tag) => (
				<span key={tag} className="chip gap-1 py-0.5 pr-1 text-text-primary">
					{tag}
					<button type="button" aria-label={`Remove ${tag}`} onClick={() => onChange(value.filter((t) => t !== tag))} className="flex size-4 items-center justify-center rounded-full text-text-muted hover:text-text-primary">
						<Symbol name="close" size={12} />
					</button>
				</span>
			))}
			<input
				value={input}
				onChange={(e) => setInput(e.target.value)}
				onKeyDown={onKeyDown}
				onBlur={add}
				placeholder={value.length ? "" : placeholder}
				className="min-w-[120px] flex-1 bg-transparent px-1 text-[13px] text-text-primary outline-none placeholder:text-text-muted"
			/>
		</div>
	);
}

export function Select({ value, onChange, options, id }: { value: string; onChange: (v: string) => void; options: Array<{ value: string; label: string }>; id?: string }) {
	return (
		<div className="relative">
			<select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="input appearance-none pr-8">
				{options.map((o) => (
					<option key={o.value} value={o.value} className="bg-elevated">
						{o.label}
					</option>
				))}
			</select>
			<Symbol name="expand_more" size={16} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted" />
		</div>
	);
}
