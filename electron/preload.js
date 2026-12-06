// Preload runs in a sandbox: only `require("electron")` is available.
const { contextBridge, ipcRenderer, webUtils } = require("electron");

/** Subscribes to a main → renderer event and returns an unsubscribe function. */
function subscribe(channel, callback) {
	const listener = (_event, payload) => callback(payload);
	ipcRenderer.on(channel, listener);
	return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld("dockevUpdater", {
	getState: () => ipcRenderer.invoke("updater:getState"),
	getVersion: () => ipcRenderer.invoke("updater:getVersion"),
	check: () => ipcRenderer.invoke("updater:check"),
	install: () => ipcRenderer.invoke("updater:install"),
	onState: (callback) => subscribe("updater:state", callback)
});

contextBridge.exposeInMainWorld("dockevWindow", {
	platform: process.platform,
	minimize: () => ipcRenderer.invoke("window:minimize"),
	maximize: () => ipcRenderer.invoke("window:maximize"),
	close: () => ipcRenderer.invoke("window:close"),
	openExternal: (url) => ipcRenderer.invoke("window:openExternal", url),
	startup: {
		get: () => ipcRenderer.invoke("startup:get"),
		set: (enabled) => ipcRenderer.invoke("startup:set", enabled)
	},
	widget: {
		toggle: () => ipcRenderer.invoke("widget:toggle"),
		resize: (width, height) => ipcRenderer.invoke("widget:resize", width, height),
		openDashboard: () => ipcRenderer.invoke("widget:openDashboard"),
		setPinned: (isPinned) => ipcRenderer.invoke("widget:setPinned", isPinned)
	},
	launch: {
		/** request: { path, ide, command?, projectId? } */
		ide: (request) => ipcRenderer.invoke("launch:ide", request)
	},
	run: {
		devServer: (projectPath, customCommand, envVars, packageManager, title) =>
			ipcRenderer.invoke("run:devServer", projectPath, customCommand, envVars, packageManager, title)
	},
	git: {
		getSummary: (projectPath) => ipcRenderer.invoke("git:getSummary", projectPath),
		getStatus: (projectPath) => ipcRenderer.invoke("git:getStatus", projectPath),
		getRemoteUrl: (projectPath) => ipcRenderer.invoke("git:getRemoteUrl", projectPath),
		getDiff: (projectPath, filePath) => ipcRenderer.invoke("git:getDiff", projectPath, filePath),
		diagnose: (projectPath) => ipcRenderer.invoke("git:diagnose", projectPath),
		trustDirectory: (projectPath) => ipcRenderer.invoke("git:trustDirectory", projectPath)
	}
});

contextBridge.exposeInMainWorld("dockevFiles", {
	/** Absolute path of a file/folder dropped onto the window. */
	getPathForFile: (file) => webUtils.getPathForFile(file)
});

contextBridge.exposeInMainWorld("dockevDialog", {
	selectFolder: () => ipcRenderer.invoke("dialog:selectFolder")
});

contextBridge.exposeInMainWorld("dockevShell", {
	openFolder: (folderPath) => ipcRenderer.invoke("shell:openFolder", folderPath)
});

contextBridge.exposeInMainWorld("dockevDetect", {
	modules: (projectPath) => ipcRenderer.invoke("detect:modules", projectPath),
	installedIDEs: () => ipcRenderer.invoke("detect:installedIDEs")
});

contextBridge.exposeInMainWorld("dockevProject", {
	getDetails: (projectPath) => ipcRenderer.invoke("project:getDetails", projectPath),
	getStats: (projectPath) => ipcRenderer.invoke("project:getStats", projectPath),
	exists: (paths) => ipcRenderer.invoke("project:exists", paths),
	moveFolder: (sourcePath, destinationDir, excludeNodeModules, deleteSource) =>
		ipcRenderer.invoke("project:moveFolder", sourcePath, destinationDir, excludeNodeModules, deleteSource),
	checkNodeModules: (projectPath, modulePaths) =>
		ipcRenderer.invoke("project:checkNodeModules", projectPath, modulePaths),
	installPackages: (projectPath, packageManager, modulePath) =>
		ipcRenderer.invoke("project:installPackages", projectPath, packageManager, modulePath),
	onInstallOutput: (callback) => subscribe("project:installPackages:output", callback),
	onMoveProgress: (callback) => subscribe("project:moveFolder:progress", callback),
	onProjectOpened: (callback) => subscribe("project:opened", callback),
	syncProjects: (projects) => ipcRenderer.invoke("projects:sync", projects)
});
