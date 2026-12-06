import { ipcMain, type IpcMainInvokeEvent } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const DEV_SERVER_URL = "http://localhost:5173";

let distDir = "";
let isDev = false;

export function configureIpc(options: { distDir: string; isDev: boolean }) {
	distDir = path.resolve(options.distDir);
	isDev = options.isDev;
}

/** Only our own pages (Vite dev server in development, the bundled dist folder in production) may call IPC. */
export function isTrustedUrl(url: string | undefined): boolean {
	if (!url) return false;
	if (isDev && url.startsWith(DEV_SERVER_URL)) return true;
	if (url.startsWith("file://")) {
		try {
			const filePath = path.resolve(fileURLToPath(url.split("#")[0]));
			return filePath.startsWith(distDir + path.sep) || filePath === distDir;
		} catch {
			return false;
		}
	}
	return false;
}

type Handler = (event: IpcMainInvokeEvent, ...args: unknown[]) => unknown;

/** `ipcMain.handle` with sender validation. */
export function handle(channel: string, handler: Handler) {
	ipcMain.handle(channel, (event, ...args) => {
		if (!isTrustedUrl(event.senderFrame?.url)) {
			throw new Error(`Blocked IPC call to "${channel}" from an untrusted frame`);
		}
		return handler(event, ...args);
	});
}
