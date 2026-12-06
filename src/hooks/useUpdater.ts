import { useEffect, useState } from "react";
import type { UpdateState } from "../types/window";

/** Live auto-update state from the main process (undefined outside Electron or while loading). */
export function useUpdater() {
	const [state, setState] = useState<UpdateState | undefined>(undefined);
	const [version, setVersion] = useState<string>("");

	useEffect(() => {
		const api = window.dockevUpdater;
		if (!api) return;
		api.getState().then(setState).catch(() => undefined);
		api.getVersion().then(setVersion).catch(() => undefined);
		return api.onState(setState);
	}, []);

	return {
		state,
		version,
		check: () => window.dockevUpdater?.check().then(setState),
		install: () => window.dockevUpdater?.install()
	};
}
