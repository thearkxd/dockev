import { app, BrowserWindow, dialog, globalShortcut, Menu, nativeImage, shell, Tray, type IpcMainInvokeEvent } from "electron";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { configureIpc, DEV_SERVER_URL, handle, isTrustedUrl } from "./lib/ipc.js";
import { normalizePath, assertString } from "./lib/paths.js";
import { fixMacPath } from "./lib/process.js";
import { registerGitIpc } from "./ipc/git.js";
import { launchIde, registerLaunchIpc } from "./ipc/launch.js";
import { registerProjectIpc } from "./ipc/project.js";
import { checkForUpdates, getUpdateState, registerUpdater } from "./ipc/updater.js";

// Compiled to dist-electron/main.js — the app root is one level up.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.join(__dirname, "..");
const DIST_DIR = path.join(APP_ROOT, "dist");
const PRELOAD = path.join(APP_ROOT, "electron", "preload.js");
const isDev = !app.isPackaged;

configureIpc({ distDir: DIST_DIR, isDev });
Menu.setApplicationMenu(null);

const iconDir = isDev ? path.join(APP_ROOT, "public") : DIST_DIR;
const windowIcon = path.join(iconDir, process.platform === "win32" ? "dockev_windows.ico" : "dockev_logo_light_wbg.png");
const trayIconPath = path.join(iconDir, process.platform === "win32" ? "dockev_windows.ico" : "dockev_logo_white.png");

let mainWindow: BrowserWindow | null = null;
let widgetWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;

// ─── Launch at login ─────────────────────────────────────────────────────────

// Login launches pass this flag so Dockev starts in the tray without a window.
const HIDDEN_ARG = "--hidden";
const loginItemArgs = [HIDDEN_ARG];
// In dev the executable is the bare electron binary, so registering it would be wrong.
const launchAtLoginSupported = !isDev && (process.platform === "win32" || process.platform === "darwin");
const startHidden = process.argv.includes(HIDDEN_ARG) || (process.platform === "darwin" && app.getLoginItemSettings().wasOpenedAtLogin);

function getLaunchAtLogin() {
	if (!launchAtLoginSupported) return { supported: false, enabled: false };
	return { supported: true, enabled: app.getLoginItemSettings({ args: loginItemArgs }).openAtLogin };
}

function setLaunchAtLogin(enabled: boolean) {
	if (!launchAtLoginSupported) throw new Error("Launch at login is not available in this build");
	app.setLoginItemSettings({ openAtLogin: enabled, openAsHidden: true, args: loginItemArgs });
	return getLaunchAtLogin();
}

// ─── Window helpers ──────────────────────────────────────────────────────────

function hardenWebContents(win: BrowserWindow) {
	// Never navigate away from the app; open http(s) links in the browser instead.
	win.webContents.setWindowOpenHandler(({ url }) => {
		if (/^https?:\/\//.test(url)) shell.openExternal(url);
		return { action: "deny" };
	});
	win.webContents.on("will-navigate", (event, url) => {
		if (!isTrustedUrl(url)) event.preventDefault();
	});
}

function loadRoute(win: BrowserWindow, hash = "") {
	if (isDev) {
		win.loadURL(`${DEV_SERVER_URL}/${hash ? `#${hash}` : ""}`).catch((error) => console.error("Failed to load dev server:", error));
	} else {
		win.loadFile(path.join(DIST_DIR, "index.html"), hash ? { hash } : undefined);
	}
}

const webPreferences = {
	preload: PRELOAD,
	contextIsolation: true,
	nodeIntegration: false,
	sandbox: true,
	webSecurity: true
};

function showMainWindow() {
	if (!mainWindow) {
		createMainWindow();
		return;
	}
	if (mainWindow.isMinimized()) mainWindow.restore();
	mainWindow.show();
	mainWindow.focus();
}

function createMainWindow(show = true) {
	mainWindow = new BrowserWindow({
		width: 1280,
		height: 820,
		minWidth: 900,
		minHeight: 600,
		frame: false,
		icon: windowIcon,
		backgroundColor: "#0A0A0B",
		show: false,
		webPreferences
	});
	hardenWebContents(mainWindow);
	loadRoute(mainWindow);
	if (show) mainWindow.once("ready-to-show", () => mainWindow?.show());

	mainWindow.on("close", (event) => {
		if (!isQuitting) {
			event.preventDefault();
			mainWindow?.hide();
		}
	});
	mainWindow.on("closed", () => {
		mainWindow = null;
	});
}

// ─── Widget ──────────────────────────────────────────────────────────────────

const WIDGET_CONFIG_FILE = path.join(app.getPath("userData"), "widget-config.json");

interface WidgetConfig {
	x?: number;
	y?: number;
	width?: number;
	height?: number;
	isVisible?: boolean;
}

function loadWidgetConfig(): WidgetConfig {
	try {
		if (existsSync(WIDGET_CONFIG_FILE)) return JSON.parse(readFileSync(WIDGET_CONFIG_FILE, "utf-8"));
	} catch (error) {
		console.error("Failed to load widget config:", error);
	}
	return { width: 360, height: 520, isVisible: false };
}

function saveWidgetConfig(config: WidgetConfig) {
	try {
		writeFileSync(WIDGET_CONFIG_FILE, JSON.stringify(config));
	} catch (error) {
		console.error("Failed to save widget config:", error);
	}
}

let widgetSaveTimer: NodeJS.Timeout | null = null;

function createWidgetWindow(show: boolean) {
	if (widgetWindow) {
		if (show) {
			if (widgetWindow.isMinimized()) widgetWindow.restore();
			widgetWindow.show();
		}
		return;
	}
	const config = loadWidgetConfig();
	widgetWindow = new BrowserWindow({
		width: config.width || 360,
		height: config.height || 520,
		minWidth: 300,
		minHeight: 400,
		x: config.x,
		y: config.y,
		frame: false,
		transparent: true,
		resizable: true,
		skipTaskbar: true,
		show: false,
		icon: windowIcon,
		vibrancy: "hud",
		visualEffectState: "active",
		webPreferences
	});
	hardenWebContents(widgetWindow);
	loadRoute(widgetWindow, "/widget");
	if (show) widgetWindow.once("ready-to-show", () => widgetWindow?.show());

	const saveState = () => {
		if (widgetSaveTimer) clearTimeout(widgetSaveTimer);
		widgetSaveTimer = setTimeout(() => {
			if (!widgetWindow || widgetWindow.isDestroyed()) return;
			const [x, y] = widgetWindow.getPosition();
			const [width, height] = widgetWindow.getSize();
			saveWidgetConfig({ x, y, width, height, isVisible: widgetWindow.isVisible() });
		}, 500);
	};
	widgetWindow.on("move", saveState);
	widgetWindow.on("resize", saveState);
	widgetWindow.on("show", saveState);
	widgetWindow.on("hide", saveState);
	widgetWindow.on("close", (event) => {
		if (!isQuitting) {
			event.preventDefault();
			widgetWindow?.hide();
		}
	});
	widgetWindow.on("closed", () => {
		widgetWindow = null;
	});
}

function toggleWidget() {
	if (!widgetWindow) createWidgetWindow(true);
	else if (widgetWindow.isVisible()) widgetWindow.hide();
	else widgetWindow.show();
}

// ─── Tray ────────────────────────────────────────────────────────────────────

interface TrayProject {
	id: string;
	name: string;
	path: string;
	ide: string;
	ideCommand?: string;
}

let trayProjects: TrayProject[] = [];

function notifyProjectOpened(projectId: string) {
	for (const win of [mainWindow, widgetWindow]) {
		if (win && !win.isDestroyed()) win.webContents.send("project:opened", projectId);
	}
}

function updateTray() {
	if (!tray) return;
	const projectItems = trayProjects.slice(0, 25).map((p) => ({
		label: p.name,
		click: () => {
			launchIde({ path: p.path, ide: p.ide, command: p.ideCommand })
				.then(() => notifyProjectOpened(p.id))
				.catch((error: Error) => dialog.showErrorBox("Dockev", error.message));
		}
	}));
	tray.setContextMenu(
		Menu.buildFromTemplate([
			{ label: "Show Dockev", click: showMainWindow },
			{ label: "Toggle Widget", accelerator: "Alt+D", click: toggleWidget },
			{ type: "separator" },
			{ label: "Recent projects", submenu: projectItems.length > 0 ? projectItems : [{ label: "No projects", enabled: false }] },
			{ type: "separator" },
			{
				label: "Check for updates",
				enabled: getUpdateState().status !== "unsupported",
				click: () => {
					showMainWindow();
					void checkForUpdates();
				}
			},
			{
				label: "Quit",
				click: () => {
					isQuitting = true;
					app.quit();
				}
			}
		])
	);
}

function createTray() {
	const image = nativeImage.createFromPath(trayIconPath).resize({ width: 16, height: 16 });
	if (process.platform === "darwin") image.setTemplateImage(true);
	tray = new Tray(image);
	tray.setToolTip("Dockev");
	tray.on("click", () => {
		if (mainWindow?.isVisible()) mainWindow.hide();
		else showMainWindow();
	});
	updateTray();
}

// ─── IPC: window / shell / dialog ────────────────────────────────────────────

function senderWindow(event: IpcMainInvokeEvent) {
	return BrowserWindow.fromWebContents(event.sender);
}

function registerWindowIpc() {
	handle("window:minimize", (e) => senderWindow(e)?.minimize());
	handle("window:maximize", (e) => {
		const win = senderWindow(e);
		if (!win) return;
		if (win.isMaximized()) win.unmaximize();
		else win.maximize();
	});
	handle("window:close", (e) => senderWindow(e)?.close());
	handle("window:openExternal", async (_e, url) => {
		const value = assertString(url, "url");
		let parsed: URL;
		try {
			parsed = new URL(value);
		} catch {
			throw new Error("Invalid URL");
		}
		if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
			throw new Error(`Blocked opening a ${parsed.protocol} link`);
		}
		await shell.openExternal(parsed.toString());
	});

	handle("dialog:selectFolder", async (e) => {
		const win = senderWindow(e) ?? mainWindow;
		const options = { properties: ["openDirectory" as const], title: "Select Project Folder" };
		const result = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options);
		return result.canceled ? null : result.filePaths[0] ?? null;
	});

	handle("shell:openFolder", async (_e, folderPath) => {
		const target = normalizePath(folderPath);
		const error = await shell.openPath(target);
		if (error) throw new Error(error);
		return true;
	});

	handle("startup:get", () => getLaunchAtLogin());
	handle("startup:set", (_e, enabled) => setLaunchAtLogin(enabled === true));

	handle("widget:toggle", () => toggleWidget());
	handle("widget:setPinned", (_e, pinned) => {
		if (widgetWindow && !widgetWindow.isDestroyed()) {
			widgetWindow.setResizable(pinned !== true);
			widgetWindow.setAlwaysOnTop(pinned === true);
		}
	});
	handle("widget:resize", (_e, width, height) => {
		if (widgetWindow && typeof width === "number" && typeof height === "number") widgetWindow.setSize(Math.round(width), Math.round(height));
	});
	handle("widget:openDashboard", () => showMainWindow());

	handle("projects:sync", (_e, projects) => {
		if (!Array.isArray(projects)) return;
		trayProjects = projects
			.filter((p): p is TrayProject => !!p && typeof p.id === "string" && typeof p.name === "string" && typeof p.path === "string" && typeof p.ide === "string")
			.map((p) => ({ id: p.id, name: p.name, path: p.path, ide: p.ide, ideCommand: typeof p.ideCommand === "string" ? p.ideCommand : undefined }));
		updateTray();
	});
}

// ─── App lifecycle ───────────────────────────────────────────────────────────

const WIDGET_SHORTCUT = "Alt+D";

// Keep dev runs separate from an installed Dockev (own lock, settings and cache).
if (isDev) app.setPath("userData", path.join(app.getPath("appData"), "dockev-dev"));

if (!app.requestSingleInstanceLock()) {
	app.quit();
} else {
	app.on("second-instance", showMainWindow);

	app.whenReady().then(async () => {
		await fixMacPath();
		registerWindowIpc();
		registerGitIpc();
		registerProjectIpc();
		registerLaunchIpc(notifyProjectOpened);
		registerUpdater({
			beforeInstall: () => {
				isQuitting = true;
			}
		});

		// Started from login: stay in the tray until the user opens Dockev.
		createMainWindow(!startHidden);
		createTray();
		// The widget is created lazily — only restore it at startup if it was open last time.
		if (loadWidgetConfig().isVisible) createWidgetWindow(true);

		if (!globalShortcut.register(WIDGET_SHORTCUT, toggleWidget)) {
			console.warn(`Could not register the ${WIDGET_SHORTCUT} shortcut (already in use by another app).`);
		}

		app.on("activate", () => {
			if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
			else showMainWindow();
		});
	});

	app.on("window-all-closed", () => {
		if (process.platform !== "darwin") app.quit();
	});
	app.on("will-quit", () => globalShortcut.unregisterAll());
	app.on("before-quit", () => {
		isQuitting = true;
	});
}
