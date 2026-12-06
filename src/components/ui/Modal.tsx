import { useEffect, useRef, type ReactNode } from "react";
import { Symbol } from "./Symbol";

interface ModalProps {
	isOpen: boolean;
	onClose: () => void;
	title: string;
	description?: ReactNode;
	children: ReactNode;
	footer?: ReactNode;
	width?: number;
	/** Disable closing via backdrop / Escape (e.g. while a long operation runs). */
	locked?: boolean;
}

export function Modal({ isOpen, onClose, title, description, children, footer, width = 560, locked = false }: ModalProps) {
	const panelRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!isOpen) return;
		const previous = document.activeElement as HTMLElement | null;
		const first = panelRef.current?.querySelector<HTMLElement>("input, select, textarea, button:not([data-close])");
		first?.focus();
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape" && !locked) {
				e.stopPropagation();
				onClose();
			}
		};
		window.addEventListener("keydown", onKey);
		return () => {
			window.removeEventListener("keydown", onKey);
			previous?.focus?.();
		};
	}, [isOpen, locked, onClose]);

	if (!isOpen) return null;

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center p-6">
			<div className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" onClick={() => !locked && onClose()} aria-hidden="true" />
			<div
				ref={panelRef}
				role="dialog"
				aria-modal="true"
				aria-labelledby="modal-title"
				className="relative flex max-h-[88vh] w-full flex-col rounded-2xl border border-border-strong bg-surface-dark shadow-popover"
				style={{ maxWidth: width, animation: "fadeInSlide 0.15s ease-out" }}
			>
				<div className="flex items-start gap-4 border-b border-border-dark px-5 py-4">
					<div className="min-w-0 flex-1">
						<h2 id="modal-title" className="text-[15px] font-semibold">
							{title}
						</h2>
						{description && <p className="mt-0.5 text-text-muted">{description}</p>}
					</div>
					<button data-close aria-label="Close" onClick={onClose} disabled={locked} className="btn-icon -mr-1.5 -mt-0.5 size-7">
						<Symbol name="close" size={18} />
					</button>
				</div>
				<div className="custom-scrollbar flex-1 overflow-y-auto px-5 py-5">{children}</div>
				{footer && <div className="flex items-center justify-end gap-2 border-t border-border-dark px-5 py-3.5">{footer}</div>}
			</div>
		</div>
	);
}

export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: ReactNode; error?: string; children: ReactNode; htmlFor?: string }) {
	return (
		<div className="flex flex-col gap-1.5">
			<label htmlFor={htmlFor} className="text-xs font-medium text-text-secondary">
				{label}
			</label>
			{children}
			{error ? <p className="text-xs text-danger">{error}</p> : hint ? <p className="text-xs text-text-muted">{hint}</p> : null}
		</div>
	);
}
