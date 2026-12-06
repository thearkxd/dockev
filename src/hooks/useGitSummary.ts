import { useEffect, useState } from "react";
import type { GitSummary } from "../types/window";

const TTL_MS = 30_000;
const MAX_CONCURRENT = 3;

type Entry = { at: number; value: GitSummary | null; promise?: Promise<GitSummary | null> };
const cache = new Map<string, Entry>();
const subscribers = new Map<string, Set<(value: GitSummary | null) => void>>();
const queue: Array<() => void> = [];
let active = 0;

function schedule<T>(task: () => Promise<T>): Promise<T> {
	return new Promise((resolve, reject) => {
		const runTask = () => {
			active++;
			task()
				.then(resolve, reject)
				.finally(() => {
					active--;
					queue.shift()?.();
				});
		};
		if (active < MAX_CONCURRENT) runTask();
		else queue.push(runTask);
	});
}

function load(path: string, force = false): Promise<GitSummary | null> {
	const entry = cache.get(path);
	if (entry?.promise) return entry.promise;
	if (!force && entry && Date.now() - entry.at < TTL_MS) return Promise.resolve(entry.value);
	const api = window.dockevWindow?.git?.getSummary;
	if (!api) return Promise.resolve(null);
	const promise = schedule(() => api(path))
		.catch(() => null)
		.then((value) => {
			cache.set(path, { at: Date.now(), value });
			subscribers.get(path)?.forEach((cb) => cb(value));
			return value;
		});
	cache.set(path, { at: entry?.at ?? 0, value: entry?.value ?? null, promise });
	return promise;
}

/** Invalidate cached summaries (e.g. when the window regains focus). */
export function refreshGitSummaries() {
	for (const path of subscribers.keys()) load(path, true);
}

if (typeof window !== "undefined") {
	window.addEventListener("focus", refreshGitSummaries);
}

/**
 * Lightweight git status for list views: one `git status` per project, cached,
 * at most 3 in flight, refreshed when the window regains focus.
 * `undefined` = loading, `null` = not a repository.
 */
export function useGitSummary(path: string): GitSummary | null | undefined {
	const [value, setValue] = useState<GitSummary | null | undefined>(() => cache.get(path)?.value ?? undefined);

	useEffect(() => {
		let set = subscribers.get(path);
		if (!set) subscribers.set(path, (set = new Set()));
		set.add(setValue);
		load(path).then(setValue);
		return () => {
			set!.delete(setValue);
			if (set!.size === 0) subscribers.delete(path);
		};
	}, [path]);

	return value;
}
