import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

/**
 * Content-Security-Policy for the packaged app only (the dev server needs inline
 * scripts for React Fast Refresh). Everything is bundled locally; README images
 * may load over https.
 */
function contentSecurityPolicy(): Plugin {
	const policy = [
		"default-src 'self'",
		"script-src 'self'",
		"style-src 'self' 'unsafe-inline'",
		"img-src 'self' data: https:",
		"font-src 'self' data:",
		"connect-src 'self'",
		"object-src 'none'",
		"base-uri 'none'",
		"form-action 'none'",
		"frame-src 'none'"
	].join("; ");
	return {
		name: "dockev-csp",
		apply: "build",
		transformIndexHtml: () => [{ tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: policy }, injectTo: "head-prepend" }]
	};
}

export default defineConfig({
	base: "./",
	plugins: [react(), contentSecurityPolicy()],
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "./src")
		}
	},
	build: {
		outDir: "dist",
		chunkSizeWarningLimit: 900
	}
});
