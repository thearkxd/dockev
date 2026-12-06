import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";

export function PageTransition({ children }: { children: ReactNode }) {
	const location = useLocation();
	return (
		<div key={location.pathname} style={{ animation: "fadeInSlide 0.18s ease-out" }}>
			{children}
		</div>
	);
}
