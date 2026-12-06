import { expect, afterEach } from "vitest";
import { cleanup } from "@testing-library/react";
import * as matchers from "@testing-library/jest-dom/matchers";

expect.extend(matchers);

// Newer Node versions ship an experimental global `localStorage` that shadows jsdom's
// and is unusable without --localstorage-file. Install a simple in-memory Storage.
class MemoryStorage implements Storage {
	private data = new Map<string, string>();
	get length() {
		return this.data.size;
	}
	clear() {
		this.data.clear();
	}
	getItem(key: string) {
		return this.data.has(key) ? this.data.get(key)! : null;
	}
	key(index: number) {
		return [...this.data.keys()][index] ?? null;
	}
	removeItem(key: string) {
		this.data.delete(key);
	}
	setItem(key: string, value: string) {
		this.data.set(key, String(value));
	}
}
for (const name of ["localStorage", "sessionStorage"] as const) {
	Object.defineProperty(globalThis, name, { value: new MemoryStorage(), configurable: true, writable: true });
}

afterEach(() => {
	cleanup();
	localStorage.clear();
});
