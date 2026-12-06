import { useEffect, useState } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { ProjectsPage } from "./pages/ProjectsPage";
import { ProjectDetailPage } from "./pages/ProjectDetailPage";
import { SettingsPage } from "./pages/SettingsPage";
import { WidgetPage } from "./pages/WidgetPage";
import { PageTransition } from "./components/shared/PageTransition";
import { Spotlight } from "./components/shared/Spotlight";
import { ConfirmHost } from "./components/ui/ConfirmDialog";
import { UpdateNotifier } from "./components/shared/UpdateNotifier";
import { ErrorBoundary } from "./components/ui/ErrorBoundary";
import { ProjectsProvider } from "./state/ProjectsContext";

export default function App() {
	const location = useLocation();
	const isWidget = location.pathname === "/widget";
	const [isSpotlightOpen, setIsSpotlightOpen] = useState(false);

	useEffect(() => {
		if (isWidget) return;
		const handleKeyDown = (e: KeyboardEvent) => {
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
				e.preventDefault();
				setIsSpotlightOpen((open) => !open);
			}
		};
		const handleOpen = () => setIsSpotlightOpen(true);
		window.addEventListener("keydown", handleKeyDown);
		window.addEventListener("openSpotlight", handleOpen);
		return () => {
			window.removeEventListener("keydown", handleKeyDown);
			window.removeEventListener("openSpotlight", handleOpen);
		};
	}, [isWidget]);

	return (
		<ErrorBoundary>
			<ProjectsProvider readOnly={isWidget}>
				<div className={`text-text-primary font-display antialiased ${isWidget ? "bg-transparent h-screen w-screen" : "bg-background-dark"}`}>
					<PageTransition>
						<Routes>
							<Route path="/" element={<ProjectsPage />} />
							<Route path="/project/:id" element={<ProjectDetailPage />} />
							<Route path="/settings" element={<SettingsPage />} />
							<Route path="/widget" element={<WidgetPage />} />
							<Route path="*" element={<Navigate to="/" replace />} />
						</Routes>
					</PageTransition>
					{!isWidget && <Spotlight isOpen={isSpotlightOpen} onClose={() => setIsSpotlightOpen(false)} />}
					{!isWidget && <UpdateNotifier />}
					<ConfirmHost />
					<Toaster
						position="bottom-right"
						toastOptions={{
							duration: 3000,
							style: {
								background: "#141416",
								color: "#EDEDEF",
								border: "1px solid #26262B",
								borderRadius: "10px",
								fontSize: "13px",
								padding: "8px 12px",
								maxWidth: "420px",
								whiteSpace: "pre-line"
							},
							success: { iconTheme: { primary: "#5BB98C", secondary: "#0A0A0B" } },
							error: { iconTheme: { primary: "#E57373", secondary: "#0A0A0B" } }
						}}
					/>
				</div>
			</ProjectsProvider>
		</ErrorBoundary>
	);
}
