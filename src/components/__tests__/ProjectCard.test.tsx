import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ProjectGridCard, ProjectRow, type ProjectItemProps } from "../project/ProjectCard";
import type { Project } from "../../types/Project";

vi.stubGlobal("dockevWindow", { git: { getSummary: vi.fn().mockResolvedValue(null) } });

const project: Project = {
	id: "1",
	name: "Test Project",
	path: "/test/path",
	category: "Web",
	tags: ["React", "TypeScript"],
	defaultIde: "vscode",
	color: "#6366F1",
	description: "A test project"
};

function props(overrides: Partial<ProjectItemProps> = {}): ProjectItemProps {
	return {
		project,
		now: Date.now(),
		onSelect: vi.fn(),
		onOpen: vi.fn(),
		onOpenTerminal: vi.fn(),
		onContextMenu: vi.fn(),
		...overrides
	};
}

describe("ProjectGridCard", () => {
	it("renders name, description and stack", () => {
		render(<ProjectGridCard {...props()} />);
		expect(screen.getByText("Test Project")).toBeInTheDocument();
		expect(screen.getByText("A test project")).toBeInTheDocument();
		expect(screen.getByText(/React/)).toBeInTheDocument();
	});

	it("opens on Enter and shows details on Shift+Enter", () => {
		const p = props();
		render(<ProjectGridCard {...p} />);
		const card = screen.getByText("Test Project").closest("[data-project-item]") as HTMLElement;
		fireEvent.keyDown(card, { key: "Enter" });
		expect(p.onOpen).toHaveBeenCalledWith(project);
		fireEvent.keyDown(card, { key: "Enter", shiftKey: true });
		expect(p.onSelect).toHaveBeenCalledWith(project);
	});

	it("opens a terminal on Ctrl+Enter", () => {
		const p = props();
		render(<ProjectGridCard {...p} />);
		const card = screen.getByText("Test Project").closest("[data-project-item]") as HTMLElement;
		fireEvent.keyDown(card, { key: "Enter", ctrlKey: true });
		expect(p.onOpenTerminal).toHaveBeenCalledWith(project);
	});
});

describe("ProjectRow", () => {
	it("shows the never-opened state", () => {
		render(<ProjectRow {...props()} />);
		expect(screen.getByText("Test Project")).toBeInTheDocument();
		expect(screen.getByText(/never/i)).toBeInTheDocument();
	});

	it("marks missing folders", () => {
		render(<ProjectRow {...props({ missing: true })} />);
		expect(screen.getByText(/missing/i)).toBeInTheDocument();
	});
});
