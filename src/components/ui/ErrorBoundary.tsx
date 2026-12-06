import { Component, type ErrorInfo, type ReactNode } from "react";

interface State {
	error: Error | null;
}

/** Catches render errors so one broken view doesn't take the whole app down. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
	state: State = { error: null };

	static getDerivedStateFromError(error: Error): State {
		return { error };
	}

	componentDidCatch(error: Error, info: ErrorInfo) {
		console.error("Render error:", error, info.componentStack);
	}

	render() {
		if (!this.state.error) return this.props.children;
		return (
			<div className="h-screen flex items-center justify-center bg-background-dark p-8">
				<div className="card max-w-md w-full p-6 flex flex-col gap-4">
					<div className="flex flex-col gap-1.5">
						<h2 className="text-[15px] font-semibold">Something went wrong</h2>
						<p className="text-text-secondary font-mono text-xs break-words">{this.state.error.message}</p>
					</div>
					<div className="flex gap-2">
						<button className="btn-secondary" onClick={() => this.setState({ error: null })}>
							Try again
						</button>
						<button className="btn-primary" onClick={() => window.location.reload()}>
							Reload
						</button>
					</div>
				</div>
			</div>
		);
	}
}
