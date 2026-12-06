import { app, BrowserWindow } from "electron";
import electronUpdater from "electron-updater";
import { handle } from "../lib/ipc.js";

// electron-updater is CommonJS; this is the ESM-safe way to reach autoUpdater.
const { autoUpdater } = electronUpdater;

export type UpdateState =
	| { status: "unsupported"; reason: string }
	| { status: "idle"; lastChecked?: number }
	| { status: "checking" }
	| { status: "available"; version: string }
	| { status: "downloading"; version: string; percent: number }
	| { status: "downloaded"; version: string; notes?: string }
	| { status: "not-available"; lastChecked: number }
	| { status: "error"; message: string };

const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // every 6 hours
const FIRST_CHECK_DELAY_MS = 15_000; // don't compete with startup work

let state: UpdateState = { status: "idle" };
let availableVersion = "";

function setState(next: UpdateState) {
	state = next;
	for (const win of BrowserWindow.getAllWindows()) {
		if (!win.isDestroyed()) win.webContents.send("updater:state", state);
	}
}

function supportReason(): string | null {
	if (!app.isPackaged) return "Updates are disabled in development builds.";
	// Linux only self-updates when running as an AppImage.
	if (process.platform === "linux" && !process.env.APPIMAGE) return "Automatic updates are only available for the AppImage build.";
	return null;
}

function friendlyError(error: unknown): string {
	const message = error instanceof Error ? error.message : String(error);
	if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|net::ERR_/i.test(message)) return "Couldn't reach GitHub. Check your internet connection.";
	if (/latest(-mac|-linux)?\.yml/i.test(message) && /404/.test(message)) return "No update information was published for this release yet.";
	if (/code signature|not signed/i.test(message)) return "This build isn't code-signed, so macOS can't install updates automatically. Download the new version from GitHub.";
	// Keep the first line only — electron-updater appends long HTTP dumps.
	return message.split("\n")[0].slice(0, 300);
}

async function check(): Promise<UpdateState> {
	const reason = supportReason();
	if (reason) return state;
	if (state.status === "checking" || state.status === "downloading" || state.status === "downloaded") return state;
	try {
		await autoUpdater.checkForUpdates();
	} catch (error) {
		setState({ status: "error", message: friendlyError(error) });
	}
	return state;
}

/**
 * Wires electron-updater to GitHub Releases (configured via `build.publish` in package.json).
 * Updates download in the background and install on quit, or immediately via "Restart & update".
 */
export function registerUpdater({ beforeInstall }: { beforeInstall: () => void }) {
	const reason = supportReason();
	if (reason) state = { status: "unsupported", reason };

	handle("updater:getState", () => state);
	handle("updater:getVersion", () => app.getVersion());
	handle("updater:check", () => check());
	handle("updater:install", () => {
		if (state.status !== "downloaded") throw new Error("No update has been downloaded yet.");
		beforeInstall();
		// Let the IPC reply go out before the app quits.
		setImmediate(() => autoUpdater.quitAndInstall(false, true));
		return true;
	});

	if (reason) return;

	autoUpdater.autoDownload = true;
	autoUpdater.autoInstallOnAppQuit = true;
	autoUpdater.allowPrerelease = false;
	autoUpdater.logger = null;

	autoUpdater.on("checking-for-update", () => setState({ status: "checking" }));
	autoUpdater.on("update-available", (info) => {
		availableVersion = info.version;
		setState({ status: "available", version: info.version });
	});
	autoUpdater.on("update-not-available", () => setState({ status: "not-available", lastChecked: Date.now() }));
	autoUpdater.on("download-progress", (progress) =>
		setState({ status: "downloading", version: availableVersion, percent: Math.round(progress.percent) })
	);
	autoUpdater.on("update-downloaded", (info) => {
		const notes = typeof info.releaseNotes === "string" ? info.releaseNotes : undefined;
		setState({ status: "downloaded", version: info.version, notes });
	});
	autoUpdater.on("error", (error) => setState({ status: "error", message: friendlyError(error) }));

	setTimeout(() => void check(), FIRST_CHECK_DELAY_MS);
	setInterval(() => void check(), CHECK_INTERVAL_MS);
}

export function getUpdateState() {
	return state;
}

export function checkForUpdates() {
	return check();
}
