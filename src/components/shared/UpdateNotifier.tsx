import { useEffect, useRef } from "react";
import toast from "react-hot-toast";
import { useUpdater } from "../../hooks/useUpdater";
import { ipcErrorMessage } from "../../state/ProjectsContext";

/** Shows a persistent toast once an update has been downloaded. Mounted in the main window only. */
export function UpdateNotifier() {
	const { state, install } = useUpdater();
	const shownFor = useRef<string | null>(null);

	useEffect(() => {
		if (state?.status !== "downloaded" || shownFor.current === state.version) return;
		shownFor.current = state.version;
		toast(
			(t) => (
				<div className="flex items-center gap-3">
					<div>
						<div className="font-medium">Dockev {state.version} is ready</div>
						<div className="text-xs text-text-muted">Restart to finish updating.</div>
					</div>
					<button className="btn-ghost h-7 px-2 text-xs" onClick={() => toast.dismiss(t.id)}>
						Later
					</button>
					<button
						className="btn-primary h-7 px-2.5 text-xs"
						onClick={() => {
							toast.dismiss(t.id);
							install()?.catch((error) => toast.error(ipcErrorMessage(error)));
						}}
					>
						Restart
					</button>
				</div>
			),
			{ id: "update-ready", duration: Infinity }
		);
	}, [state, install]);

	return null;
}
