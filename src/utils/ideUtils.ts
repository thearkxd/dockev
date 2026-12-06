import type { IDE } from "../types/Settings";
import { settingsStorage } from "./settingsStorage";

const IDE_ICONS: Record<string, string> = {
	vscode: "octicon:vscode-32",
	cursor: "material-icon-theme:cursor",
	webstorm: "simple-icons:webstorm",
	idea: "simple-icons:intellijidea",
	pycharm: "simple-icons:pycharm",
	phpstorm: "simple-icons:phpstorm",
	rider: "simple-icons:rider",
	goland: "simple-icons:goland",
	clion: "simple-icons:clion",
	rubymine: "simple-icons:rubymine",
	"android-studio": "mdi:android-studio",
	sublime: "simple-icons:sublimetext",
	atom: "simple-icons:atom",
	nvim: "simple-icons:neovim",
	vim: "simple-icons:vim",
	zed: "simple-icons:zedindustries",
	windsurf: "simple-icons:windsurf"
};

/** Iconify icon name for an IDE id, or null when there is no brand icon (use initials instead). */
export function getIDEIcon(ideId: string): string | null {
	return IDE_ICONS[ideId] ?? null;
}

/** Looks an IDE up in settings. Unknown ids fall back to the id itself as command. */
export function resolveIde(ideId: string | undefined): IDE {
	const ides = settingsStorage.getAllIDEs();
	const id = ideId || settingsStorage.getSettings().defaultIde || ides[0]?.id || "vscode";
	return ides.find((ide) => ide.id === id) ?? { id, name: id, command: id };
}

export function ideInitials(name: string): string {
	const words = name.replace(/[^A-Za-z0-9 ]/g, " ").trim().split(/\s+/);
	return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
}
