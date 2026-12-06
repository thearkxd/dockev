/** @type {import('tailwindcss').Config} */
// "Graphite" design language — see TODO.md › Tasarım / UX
export default {
	content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
	darkMode: "class",
	theme: {
		extend: {
			colors: {
				// Accent: near-white. Solid accent surfaces use dark text (text-on-primary).
				primary: "#EDEDEF",
				"primary-hover": "#FFFFFF",
				"on-primary": "#0A0A0B",

				// Surfaces
				"background-dark": "#0A0A0B",
				"sidebar-dark": "#0A0A0B",
				"surface-dark": "#0F0F11",
				"surface-darker": "#0A0A0B",
				elevated: "#141416",
				"elevated-hover": "#1A1A1D",

				// Lines
				"border-dark": "#1C1C1F",
				"border-strong": "#26262B",
				hairline: "#161618",

				// Text
				"text-primary": "#EDEDEF",
				"text-secondary": "#A1A1AA",
				"text-muted": "#8A8A93",

				// Semantic
				success: "#5BB98C",
				warning: "#E0A458",
				danger: "#E57373",
				info: "#6E9BFF"
			},
			fontFamily: {
				display: ["'Inter Variable'", "Inter", "system-ui", "sans-serif"],
				mono: ["'JetBrains Mono'", "ui-monospace", "monospace"]
			},
			fontSize: {
				"2xs": ["11px", "16px"]
			},
			borderRadius: {
				md: "0.4375rem",
				lg: "0.5rem",
				xl: "0.625rem",
				"2xl": "0.75rem"
			},
			boxShadow: {
				subtle: "0 1px 2px 0 rgba(0, 0, 0, 0.3)",
				glow: "none",
				popover: "0 12px 32px -8px rgba(0, 0, 0, 0.6), 0 0 0 1px #1F1F23"
			}
		}
	},
	plugins: []
};
