// Generates src/assets/iconify-subset.json — a tiny offline subset of the Iconify icons the app uses.
// Run with `npm run icons` after adding a new icon name below.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

const ICONS = {
	octicon: ["vscode-32"],
	"material-icon-theme": ["cursor"],
	mdi: ["android-studio", "github", "gitlab", "bitbucket"],
	"simple-icons": [
		"webstorm", "intellijidea", "pycharm", "phpstorm", "rider", "goland", "clion", "rubymine",
		"sublimetext", "atom", "neovim", "vim", "zedindustries", "windsurf"
	]
};

const out = [];
for (const [prefix, names] of Object.entries(ICONS)) {
	const set = JSON.parse(readFileSync(require.resolve(`@iconify-json/${prefix}/icons.json`), "utf-8"));
	const subset = { prefix, width: set.width, height: set.height, icons: {} };
	for (const name of names) {
		const icon = set.icons[name] ?? (set.aliases?.[name] && set.icons[set.aliases[name].parent]);
		if (!icon) {
			console.warn(`missing icon ${prefix}:${name}`);
			continue;
		}
		subset.icons[name] = icon;
	}
	out.push(subset);
}
writeFileSync(new URL("../src/assets/iconify-subset.json", import.meta.url), JSON.stringify(out));
console.log("wrote", out.reduce((n, s) => n + Object.keys(s.icons).length, 0), "icons");
