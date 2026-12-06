import { useEffect, useState } from "react";

/** Current time, re-rendering every `intervalMs` (for "5m ago" labels). One shared timer. */
const listeners = new Set<(now: number) => void>();
let timer: ReturnType<typeof setInterval> | null = null;

export function useNow(intervalMs = 60_000): number {
	const [now, setNow] = useState(() => Date.now());
	useEffect(() => {
		listeners.add(setNow);
		if (!timer) timer = setInterval(() => listeners.forEach((l) => l(Date.now())), intervalMs);
		return () => {
			listeners.delete(setNow);
			if (listeners.size === 0 && timer) {
				clearInterval(timer);
				timer = null;
			}
		};
	}, [intervalMs]);
	return now;
}
