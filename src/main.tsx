import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import "./index.css";
import App from "./App.tsx";
import { registerIcons } from "./utils/icons";

registerIcons();

// Mark the transparent widget window before first paint (see index.css).
if (window.location.hash.startsWith("#/widget")) document.documentElement.classList.add("is-widget");

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Root element not found");

createRoot(rootElement).render(
	<StrictMode>
		<HashRouter>
			<App />
		</HashRouter>
	</StrictMode>
);
