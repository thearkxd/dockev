import { useEffect, useRef, useState, useSyncExternalStore } from "react";

export interface ConfirmOptions {
	title: string;
	message?: string;
	confirmLabel?: string;
	cancelLabel?: string;
	danger?: boolean;
}

interface PendingConfirm extends ConfirmOptions {
	resolve: (value: boolean) => void;
}

let pending: PendingConfirm | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Promise-based replacement for window.confirm(). Requires <ConfirmHost /> to be mounted. */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
	pending?.resolve(false);
	return new Promise((resolve) => {
		pending = { ...options, resolve };
		emit();
	});
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

export function ConfirmHost() {
	const current = useSyncExternalStore(subscribe, () => pending);
	const [closing, setClosing] = useState(false);
	const confirmRef = useRef<HTMLButtonElement>(null);

	const close = (value: boolean) => {
		if (!current) return;
		current.resolve(value);
		pending = null;
		setClosing(false);
		emit();
	};

	useEffect(() => {
		if (!current) return;
		confirmRef.current?.focus();
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") close(false);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [current]);

	if (!current) return null;

	return (
		<div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
			<div className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" onClick={() => close(false)} />
			<div
				role="alertdialog"
				aria-modal="true"
				aria-labelledby="confirm-title"
				className={`relative w-full max-w-[400px] card shadow-popover p-5 flex flex-col gap-4 ${closing ? "opacity-0" : ""}`}
			>
				<div className="flex flex-col gap-1.5">
					<h2 id="confirm-title" className="text-[15px] font-semibold text-text-primary">
						{current.title}
					</h2>
					{current.message && <p className="text-text-secondary leading-relaxed whitespace-pre-line">{current.message}</p>}
				</div>
				<div className="flex justify-end gap-2">
					<button className="btn-secondary" onClick={() => close(false)}>
						{current.cancelLabel ?? "Cancel"}
					</button>
					<button ref={confirmRef} className={current.danger ? "btn bg-danger text-on-primary hover:bg-danger/90" : "btn-primary"} onClick={() => close(true)}>
						{current.confirmLabel ?? "Confirm"}
					</button>
				</div>
			</div>
		</div>
	);
}
