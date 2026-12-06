import { useCallback, useEffect, useState } from "react";
import type { GitStatus, NodeModulesStatus, ProjectDetails, ProjectStats } from "../../../types/window";
import type { Module } from "../../../types/Module";

/** Loads everything the detail page shows; git + node_modules refresh when the window regains focus. */
export function useProjectData(path: string, modules: Module[]) {
	const [details, setDetails] = useState<ProjectDetails | null | undefined>(undefined);
	const [stats, setStats] = useState<ProjectStats | null | undefined>(undefined);
	const [git, setGit] = useState<GitStatus | null | undefined>(undefined);
	const [remote, setRemote] = useState<string | null>(null);
	const [nodeModules, setNodeModules] = useState<NodeModulesStatus | null>(null);
	const modulePaths = modules.map((m) => m.path).join("\n");

	const refreshGit = useCallback(() => {
		window.dockevWindow?.git.getStatus(path).then(setGit).catch(() => setGit(null));
	}, [path]);

	const refreshNodeModules = useCallback(() => {
		const paths = modulePaths ? modulePaths.split("\n") : undefined;
		window.dockevProject?.checkNodeModules(path, paths).then(setNodeModules).catch(() => setNodeModules(null));
	}, [path, modulePaths]);

	useEffect(() => {
		setDetails(undefined);
		setStats(undefined);
		setGit(undefined);
		window.dockevProject?.getDetails(path).then(setDetails).catch(() => setDetails(null));
		window.dockevProject?.getStats(path).then(setStats).catch(() => setStats(null));
		window.dockevWindow?.git.getRemoteUrl(path).then(setRemote).catch(() => setRemote(null));
		refreshGit();
	}, [path, refreshGit]);

	useEffect(() => {
		refreshNodeModules();
	}, [refreshNodeModules]);

	useEffect(() => {
		const onFocus = () => {
			refreshGit();
			refreshNodeModules();
		};
		window.addEventListener("focus", onFocus);
		return () => window.removeEventListener("focus", onFocus);
	}, [refreshGit, refreshNodeModules]);

	return { details, stats, git, remote, nodeModules, refreshGit, refreshNodeModules };
}
