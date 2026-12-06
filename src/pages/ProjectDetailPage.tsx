import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { TitleBar, TITLEBAR_HEIGHT } from "../components/layout/TitleBar";
import { DetailHeader } from "../components/project/detail/DetailHeader";
import { ChangesCard } from "../components/project/detail/ChangesCard";
import { ReadmeCard } from "../components/project/detail/ReadmeCard";
import { ModulesSection } from "../components/project/detail/ModulesSection";
import { DetailsCard, DevServerCard, NotesCard, OpenWithCard } from "../components/project/detail/SidePanels";
import { useProjectData } from "../components/project/detail/useProjectData";
import { ProjectConfigModal } from "../components/modals/ProjectConfigModal";
import { ManageTechStackModal } from "../components/modals/ManageTechStackModal";
import { ViewAllChangesModal } from "../components/modals/ViewAllChangesModal";
import { MoveProjectModal } from "../components/modals/MoveProjectModal";
import { InstallPackagesModal } from "../components/modals/InstallPackagesModal";
import { EditModuleModal } from "../components/modals/EditModuleModal";
import { MergeModulesModal } from "../components/modals/MergeModulesModal";
import { confirmDialog } from "../components/ui/ConfirmDialog";
import { Symbol } from "../components/ui/Symbol";
import { ipcErrorMessage, useProjects } from "../state/ProjectsContext";
import { useNow } from "../hooks/useNow";
import type { Module } from "../types/Module";
import type { Project } from "../types/Project";
import type { PackageManager } from "../types/Settings";
import { settingsStorage } from "../utils/settingsStorage";
import { joinModulePath } from "../utils/pathUtils";

const DEV_COMMAND: Record<PackageManager, string> = { npm: "npm run dev", yarn: "yarn dev", pnpm: "pnpm run dev", bun: "bun run dev" };

export function ProjectDetailPage() {
	const { id } = useParams<{ id: string }>();
	const { projects } = useProjects();
	const project = projects.find((p) => p.id === id);
	const navigate = useNavigate();

	if (!project) {
		return (
			<>
				<TitleBar crumbs={[{ label: "Projects", to: "/" }]} />
				<div className="flex h-screen flex-col items-center justify-center gap-3 text-center">
					<h1 className="text-lg font-semibold">Project not found</h1>
					<p className="text-text-muted">It may have been removed.</p>
					<button className="btn-secondary" onClick={() => navigate("/")}>
						Back to projects
					</button>
				</div>
			</>
		);
	}
	// Keyed so local state resets when navigating between projects.
	return <ProjectDetailView key={project.id} project={project} />;
}

type ModalState =
	| { kind: "none" }
	| { kind: "config" }
	| { kind: "stack" }
	| { kind: "changes"; file?: string }
	| { kind: "move" }
	| { kind: "install"; modulePath?: string; moduleName?: string }
	| { kind: "editModule"; module: Module }
	| { kind: "merge" };

function ProjectDetailView({ project }: { project: Project }) {
	const { missing: missingSet, openProject, updateProject, deleteProject, toggleFavorite, setArchived, refreshMissing } = useProjects();
	const navigate = useNavigate();
	const now = useNow();
	const [modal, setModal] = useState<ModalState>({ kind: "none" });
	const modules = project.modules ?? [];
	const missing = missingSet.has(project.path);
	const { details, stats, git, remote, nodeModules, refreshGit, refreshNodeModules } = useProjectData(project.path, modules);
	const ides = settingsStorage.getAllIDEs();
	const defaultIdeId = project.defaultIde || settingsStorage.getSettings().defaultIde;

	const pm: PackageManager = details?.packageManager ?? settingsStorage.getSettings().defaultPackageManager ?? "npm";
	const devCommand = project.config?.devServerCommand || DEV_COMMAND[pm];
	const envVars = project.config?.environmentVariables;
	const missingDeps = [
		...(nodeModules?.root.hasPackageJson && !nodeModules.root.hasNodeModules ? [{ name: undefined as string | undefined, path: undefined as string | undefined }] : []),
		...(nodeModules?.modules.filter((m) => m.hasPackageJson && !m.hasNodeModules).map((m) => ({ name: m.name, path: m.path })) ?? [])
	];

	const close = () => setModal({ kind: "none" });
	const updateModules = (next: Module[]) => updateProject(project.id, { modules: next });

	const runDev = async (path: string, command: string | undefined, title: string) => {
		try {
			const result = await window.dockevWindow?.run.devServer(path, command, envVars, pm, title);
			if (result) toast.success(`Started “${result.command}” in a new terminal`);
		} catch (error) {
			toast.error(ipcErrorMessage(error));
		}
	};

	const remove = async () => {
		const ok = await confirmDialog({
			title: `Remove “${project.name}”?`,
			message: "The project is removed from Dockev. Files on disk are not touched.",
			confirmLabel: "Remove",
			danger: true
		});
		if (ok) {
			deleteProject(project.id);
			navigate("/");
		}
	};

	const relink = async () => {
		const selected = await window.dockevDialog?.selectFolder().catch(() => null);
		if (selected) {
			updateProject(project.id, { path: selected });
			setTimeout(refreshMissing, 0);
			toast.success("Folder relinked");
		}
	};

	// Keyboard: ↵ open · 1–9 open with nth IDE · T terminal (ignored while typing or a dialog is open).
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			const target = e.target as HTMLElement;
			if (modal.kind !== "none" || e.metaKey || e.ctrlKey || e.altKey || target.closest("input, textarea, select, [role=dialog], [role=menu], button, a")) return;
			if (missing) return;
			if (e.key === "Enter") openProject(project);
			else if (e.key.toLowerCase() === "t") openProject(project, { ideId: "terminal" });
			else if (/^[1-9]$/.test(e.key) && ides[Number(e.key) - 1]) openProject(project, { ideId: ides[Number(e.key) - 1].id });
			else return;
			e.preventDefault();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [modal.kind, missing, openProject, project, ides]);

	return (
		<>
			<TitleBar crumbs={[{ label: "Projects", to: "/" }, { label: project.name }]} />
			<div className="h-screen overflow-y-auto" style={{ paddingTop: TITLEBAR_HEIGHT }}>
				<main className="mx-auto flex max-w-[1120px] flex-col gap-8 px-10 pb-12 pt-10">
					<DetailHeader
						project={project}
						details={details}
						git={git}
						remote={remote}
						now={now}
						missing={missing}
						onOpen={() => openProject(project)}
						onOpenTerminal={() => openProject(project, { ideId: "terminal" })}
						onEdit={() => setModal({ kind: "config" })}
						onManageStack={() => setModal({ kind: "stack" })}
						onMove={() => setModal({ kind: "move" })}
						onToggleFavorite={() => toggleFavorite(project.id)}
						onToggleArchive={() => setArchived(project.id, !project.archived)}
						onRemove={remove}
					/>

					{missing && (
						<div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-warning/30 bg-warning/[0.06] px-4 py-3">
							<Symbol name="warning" size={18} className="text-warning" />
							<div className="min-w-0 flex-1">
								<p className="font-medium">Folder not found</p>
								<p className="truncate font-mono text-xs text-text-muted">{project.path}</p>
							</div>
							<button className="btn-secondary" onClick={relink}>
								Relink folder…
							</button>
							<button className="btn-ghost" onClick={remove}>
								Remove
							</button>
						</div>
					)}

					{missingDeps.length > 0 && (
						<div className="flex flex-col gap-2 rounded-xl border border-border-dark px-4 py-3">
							{missingDeps.map((dep) => (
								<div key={dep.path ?? "root"} className="flex items-center gap-3">
									<Symbol name="deployed_code" size={17} className="text-warning" />
									<p className="flex-1">
										Dependencies not installed{dep.name ? <span className="text-text-muted"> in {dep.name}</span> : null}
									</p>
									<button className="btn-secondary h-7 px-2.5 text-xs" onClick={() => setModal({ kind: "install", modulePath: dep.path, moduleName: dep.name })}>
										Install
									</button>
								</div>
							))}
						</div>
					)}

					<div className="flex flex-wrap items-start gap-6">
						<div className="flex min-w-0 flex-[999_1_520px] flex-col gap-6">
							<ChangesCard path={project.path} git={git} onRefresh={refreshGit} onViewAll={(file) => setModal({ kind: "changes", file })} />
							{details?.readme && <ReadmeCard readme={details.readme} truncated={details.readmeTruncated} />}
							<ModulesSection
								projectPath={project.path}
								modules={modules}
								defaultIde={project.defaultIde}
								onChange={updateModules}
								onOpen={(m) => openProject(project, { ideId: m.defaultIde || project.defaultIde, path: joinModulePath(project.path, m.path) })}
								onRunDev={(m) => runDev(joinModulePath(project.path, m.path), m.devServerCommand, `${project.name} — ${m.name}`)}
								onEdit={(m) => setModal({ kind: "editModule", module: m })}
								onMerge={() => setModal({ kind: "merge" })}
							/>
						</div>

						<aside className="flex min-w-[260px] flex-[1_1_280px] flex-col gap-4">
							<DevServerCard
								command={devCommand}
								envCount={Object.keys(envVars ?? {}).length}
								blockedReason={missingDeps.length > 0 ? "Install dependencies first — the dev server will probably fail." : undefined}
								onRun={() => runDev(project.path, project.config?.devServerCommand, project.name)}
								onConfigure={() => setModal({ kind: "config" })}
							/>
							<OpenWithCard ides={ides} defaultId={defaultIdeId} onOpen={(ideId) => openProject(project, { ideId })} />
							<DetailsCard details={details} stats={stats} />
							<NotesCard project={project} onSave={(notes) => updateProject(project.id, { notes: notes || undefined })} />
						</aside>
					</div>
				</main>
			</div>

			<ProjectConfigModal isOpen={modal.kind === "config"} project={project} onClose={close} onSave={(updates) => updateProject(project.id, updates)} />
			<ManageTechStackModal isOpen={modal.kind === "stack"} project={project} onClose={close} onSave={(updates) => updateProject(project.id, updates)} />
			<ViewAllChangesModal isOpen={modal.kind === "changes"} project={project} initialFile={modal.kind === "changes" ? modal.file : undefined} onClose={close} />
			<MoveProjectModal isOpen={modal.kind === "move"} project={project} onClose={close} onMoveComplete={(newPath) => updateProject(project.id, { path: newPath })} />
			<InstallPackagesModal
				isOpen={modal.kind === "install"}
				projectPath={project.path}
				modulePath={modal.kind === "install" ? modal.modulePath : undefined}
				moduleName={modal.kind === "install" ? modal.moduleName : undefined}
				detectedPackageManager={details?.packageManager}
				onClose={close}
				onInstalled={refreshNodeModules}
			/>
			<EditModuleModal
				isOpen={modal.kind === "editModule"}
				module={modal.kind === "editModule" ? modal.module : null}
				onClose={close}
				onSave={(updated) => updateModules(modules.map((m) => (m.id === updated.id ? updated : m)))}
			/>
			<MergeModulesModal
				isOpen={modal.kind === "merge"}
				modules={modules}
				onClose={close}
				onMerge={(sourceId, targetId) => {
					const source = modules.find((m) => m.id === sourceId);
					const target = modules.find((m) => m.id === targetId);
					if (!source || !target) return;
					const merged: Module = { ...target, techStack: [...new Set([...target.techStack, ...source.techStack])], devServerCommand: target.devServerCommand || source.devServerCommand };
					updateModules(modules.filter((m) => m.id !== sourceId).map((m) => (m.id === targetId ? merged : m)));
				}}
			/>
		</>
	);
}
