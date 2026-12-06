import { useEffect, useRef, useState, type ReactNode } from "react";
import toast from "react-hot-toast";
import { TitleBar, TITLEBAR_HEIGHT } from "../components/layout/TitleBar";
import { AddIDEModal } from "../components/modals/AddIDEModal";
import { CategoryModal } from "../components/modals/CategoryModal";
import { confirmDialog } from "../components/ui/ConfirmDialog";
import { IdeIcon } from "../components/ui/IdeIcon";
import { Select } from "../components/ui/FormControls";
import { Symbol } from "../components/ui/Symbol";
import { ipcErrorMessage, useProjects } from "../state/ProjectsContext";
import { useUpdater } from "../hooks/useUpdater";
import type { Category } from "../types/Category";
import type { LaunchAtLoginState } from "../types/window";
import type { IDE, PackageManager, Settings } from "../types/Settings";
import { modKey } from "../utils/pathUtils";
import { settingsStorage } from "../utils/settingsStorage";
import { storage } from "../utils/storage";

function Section({ title, description, action, children }: { title: string; description?: string; action?: ReactNode; children: ReactNode }) {
	return (
		<section className="flex flex-col gap-3">
			<div className="flex items-end gap-3">
				<div className="flex-1">
					<h2 className="text-[15px] font-semibold">{title}</h2>
					{description && <p className="mt-0.5 text-text-muted">{description}</p>}
				</div>
				{action}
			</div>
			<div className="card divide-y divide-hairline">{children}</div>
		</section>
	);
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
	return (
		<div className="flex items-center gap-6 px-4 py-3.5">
			<div className="flex-1">
				<div className="font-medium">{label}</div>
				{hint && <div className="mt-0.5 text-xs text-text-muted">{hint}</div>}
			</div>
			<div className="w-56 flex-none">{children}</div>
		</div>
	);
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
	return (
		<button
			role="switch"
			aria-checked={checked}
			aria-label={label}
			onClick={() => onChange(!checked)}
			className={`relative ml-auto block h-5 w-9 rounded-full transition-colors ${checked ? "bg-primary" : "bg-elevated-hover"}`}
		>
			<span className={`absolute top-0.5 size-4 rounded-full transition-all ${checked ? "left-[18px] bg-on-primary" : "left-0.5 bg-text-secondary"}`} />
		</button>
	);
}

function LaunchAtLoginRow() {
	const [state, setState] = useState<LaunchAtLoginState | null>(null);

	useEffect(() => {
		window.dockevWindow?.startup?.get().then(setState).catch(() => setState(null));
	}, []);

	if (!state?.supported) return null;

	const toggle = (enabled: boolean) => {
		setState({ ...state, enabled });
		window.dockevWindow!.startup.set(enabled)
			.then(setState)
			.catch((error) => {
				setState(state);
				toast.error(ipcErrorMessage(error));
			});
	};

	return (
		<Row label="Launch at login" hint="Start Dockev in the tray when you sign in.">
			<Switch label="Launch at login" checked={state.enabled} onChange={toggle} />
		</Row>
	);
}

function UpdatesSection() {
	const { state, version, check, install } = useUpdater();
	if (!window.dockevUpdater) return null;

	let hint = "Dockev checks GitHub for new versions automatically.";
	let action: ReactNode = (
		<button className="btn-secondary ml-auto" onClick={() => check()} disabled={state?.status === "checking"}>
			{state?.status === "checking" ? "Checking…" : "Check now"}
		</button>
	);

	switch (state?.status) {
		case "unsupported":
			hint = state.reason;
			action = null;
			break;
		case "not-available":
			hint = `You're up to date · checked ${new Date(state.lastChecked).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
			break;
		case "available":
			hint = `Version ${state.version} found — downloading…`;
			action = null;
			break;
		case "downloading":
			hint = `Downloading ${state.version} — ${state.percent}%`;
			action = (
				<div className="ml-auto h-1 w-full overflow-hidden rounded-full bg-elevated">
					<div className="h-full bg-primary transition-[width]" style={{ width: `${state.percent}%` }} />
				</div>
			);
			break;
		case "downloaded":
			hint = `Version ${state.version} is ready to install.`;
			action = (
				<button className="btn-primary ml-auto" onClick={() => install()?.catch((error) => toast.error(ipcErrorMessage(error)))}>
					Restart & update
				</button>
			);
			break;
		case "error":
			hint = state.message;
			break;
	}

	return (
		<Section title="Updates">
			<Row label={version ? `Dockev ${version}` : "Dockev"} hint={hint}>
				{action}
			</Row>
		</Section>
	);
}

const SHORTCUTS: Array<[string, string]> = [
	[`${modKey} K`, "Command palette"],
	["↵", "Open selected project"],
	[`${modKey} ↵`, "Open in terminal"],
	["⇧ ↵", "Project details"],
	["1 – 9", "Open with nth IDE (detail page)"],
	["Alt D", "Toggle desktop widget"]
];

export function SettingsPage() {
	const { projects, replaceProjects } = useProjects();
	const [settings, setSettingsState] = useState<Settings>(() => settingsStorage.getSettings());
	const [ideModal, setIdeModal] = useState<{ open: boolean; ide: IDE | null }>({ open: false, ide: null });
	const [categoryModal, setCategoryModal] = useState<{ open: boolean; category: Category | null }>({ open: false, category: null });
	const [detecting, setDetecting] = useState(false);
	const fileRef = useRef<HTMLInputElement>(null);

	// Every change is saved immediately.
	const update = (patch: Partial<Settings>) => {
		const next = { ...settings, ...patch };
		setSettingsState(next);
		settingsStorage.saveSettings(next);
	};

	const ides = settings.customIdes;

	const detectIdes = async () => {
		if (!window.dockevDetect) return;
		setDetecting(true);
		try {
			const detected = await window.dockevDetect.installedIDEs();
			const byId = new Map(ides.map((i) => [i.id, i]));
			let added = 0;
			for (const ide of detected) {
				if (byId.has(ide.id)) {
					// Refresh the resolved command (e.g. a full path found on disk).
					byId.set(ide.id, { ...byId.get(ide.id)!, command: ide.command });
				} else {
					byId.set(ide.id, ide);
					added++;
				}
			}
			const customIdes = [...byId.values()];
			update({ customIdes, defaultIde: customIdes.some((i) => i.id === settings.defaultIde) ? settings.defaultIde : (customIdes[0]?.id ?? settings.defaultIde) });
			toast.success(detected.length === 0 ? "No IDEs found" : added ? `Added ${added} IDE${added === 1 ? "" : "s"}` : "IDEs are up to date");
		} catch {
			toast.error("IDE detection failed");
		} finally {
			setDetecting(false);
		}
	};

	const saveIde = (ide: IDE) => {
		const exists = ides.some((i) => i.id === ide.id);
		update({ customIdes: exists ? ides.map((i) => (i.id === ide.id ? ide : i)) : [...ides, ide] });
	};

	const removeIde = async (ide: IDE) => {
		const used = projects.filter((p) => p.defaultIde === ide.id).length;
		const ok = await confirmDialog({
			title: `Remove ${ide.name}?`,
			message: used ? `${used} project${used === 1 ? "" : "s"} open with it; they'll fall back to the default IDE.` : "You can add it again any time.",
			confirmLabel: "Remove",
			danger: true
		});
		if (!ok) return;
		const customIdes = ides.filter((i) => i.id !== ide.id);
		update({ customIdes, defaultIde: settings.defaultIde === ide.id ? (customIdes[0]?.id ?? "") : settings.defaultIde });
	};

	const saveCategory = (category: Category) => {
		const previous = settings.categories.find((c) => c.id === category.id);
		const exists = !!previous;
		update({ categories: exists ? settings.categories.map((c) => (c.id === category.id ? category : c)) : [...settings.categories, category] });
		// Renaming a category keeps its projects in it.
		if (previous && previous.name !== category.name) {
			replaceProjects(projects.map((p) => (p.category === previous.name ? { ...p, category: category.name } : p)));
		}
	};

	const removeCategory = async (category: Category) => {
		const used = projects.filter((p) => p.category === category.name).length;
		const ok = await confirmDialog({
			title: `Delete “${category.name}”?`,
			message: used ? `${used} project${used === 1 ? "" : "s"} will become uncategorized.` : "This can't be undone.",
			confirmLabel: "Delete",
			danger: true
		});
		if (!ok) return;
		update({ categories: settings.categories.filter((c) => c.id !== category.id) });
		if (used) replaceProjects(projects.map((p) => (p.category === category.name ? { ...p, category: "" } : p)));
	};

	const exportData = () => {
		const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), projects, settings }, null, 2)], { type: "application/json" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = `dockev-backup-${new Date().toISOString().slice(0, 10)}.json`;
		a.click();
		URL.revokeObjectURL(url);
	};

	const importData = async (file: File) => {
		try {
			const text = await file.text();
			const raw = JSON.parse(text);
			// Accept both the full backup format and a bare project list.
			const imported = storage.parseProjects(JSON.stringify(Array.isArray(raw) ? raw : raw?.projects));
			const ok = await confirmDialog({
				title: `Import ${imported.length} project${imported.length === 1 ? "" : "s"}?`,
				message: "Projects with the same folder are updated, new ones are added. Nothing is deleted.",
				confirmLabel: "Import"
			});
			if (!ok) return;
			const byPath = new Map(projects.map((p) => [p.path.toLowerCase(), p]));
			for (const p of imported) byPath.set(p.path.toLowerCase(), { ...byPath.get(p.path.toLowerCase()), ...p });
			replaceProjects([...byPath.values()]);
			if (!Array.isArray(raw) && raw?.settings) {
				const merged = { ...settingsStorage.getSettings(), ...raw.settings };
				settingsStorage.saveSettings(merged);
				setSettingsState(settingsStorage.getSettings());
			}
			toast.success("Import complete");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Import failed");
		}
	};

	return (
		<>
			<TitleBar crumbs={[{ label: "Projects", to: "/" }, { label: "Settings" }]} />
			<div className="h-screen overflow-y-auto" style={{ paddingTop: TITLEBAR_HEIGHT }}>
				<main className="mx-auto flex max-w-[760px] flex-col gap-10 px-10 pb-16 pt-10">
					<div>
						<h1 className="text-[26px] font-semibold tracking-[-0.02em]">Settings</h1>
						<p className="mt-1 text-text-muted">Changes are saved automatically.</p>
					</div>

					<Section title="General">
						<Row label="Default IDE" hint="Used when a project has no IDE of its own.">
							<Select value={settings.defaultIde} onChange={(v) => update({ defaultIde: v })} options={ides.length ? ides.map((i) => ({ value: i.id, label: i.name })) : [{ value: "", label: "No IDEs configured" }]} />
						</Row>
						<Row label="Package manager" hint="Fallback when a project has no lockfile.">
							<Select
								value={settings.defaultPackageManager ?? "npm"}
								onChange={(v) => update({ defaultPackageManager: v as PackageManager })}
								options={(["npm", "pnpm", "yarn", "bun"] as const).map((m) => ({ value: m, label: m }))}
							/>
						</Row>
						<Row label="Detect tech stack" hint="Fill in technologies automatically when adding a project.">
							<Switch label="Detect tech stack" checked={settings.autoTechStackDetection} onChange={(v) => update({ autoTechStackDetection: v })} />
						</Row>
						<LaunchAtLoginRow />
					</Section>

					<Section
						title="IDEs"
						description="Editors Dockev can open projects with."
						action={
							<div className="flex gap-2">
								<button className="btn-ghost" onClick={detectIdes} disabled={detecting}>
									{detecting ? "Detecting…" : "Detect"}
								</button>
								<button className="btn-secondary" onClick={() => setIdeModal({ open: true, ide: null })}>
									<Symbol name="add" size={16} />
									Add IDE
								</button>
							</div>
						}
					>
						{ides.length === 0 && <p className="px-4 py-6 text-center text-text-muted">No IDEs yet — use Detect or add one manually.</p>}
						{ides.map((ide) => (
							<div key={ide.id} className="group flex items-center gap-3 px-4 py-2.5">
								<span className="flex size-7 items-center justify-center rounded-md bg-elevated">
									<IdeIcon id={ide.id} name={ide.name} size={15} />
								</span>
								<div className="min-w-0 flex-1">
									<div className="font-medium">
										{ide.name}
										{ide.id === settings.defaultIde && <span className="ml-2 text-2xs font-normal text-text-muted">default</span>}
									</div>
									<div className="truncate font-mono text-2xs text-text-muted">{ide.command}</div>
								</div>
								<div className="flex gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
									<button aria-label={`Edit ${ide.name}`} className="btn-icon size-7" onClick={() => setIdeModal({ open: true, ide })}>
										<Symbol name="edit" size={15} />
									</button>
									<button aria-label={`Remove ${ide.name}`} className="btn-icon size-7 hover:text-danger" onClick={() => removeIde(ide)}>
										<Symbol name="delete" size={15} />
									</button>
								</div>
							</div>
						))}
					</Section>

					<Section
						title="Categories"
						action={
							<button className="btn-secondary" onClick={() => setCategoryModal({ open: true, category: null })}>
								<Symbol name="add" size={16} />
								New category
							</button>
						}
					>
						{settings.categories.length === 0 && <p className="px-4 py-6 text-center text-text-muted">No categories.</p>}
						{settings.categories.map((category) => {
							const count = projects.filter((p) => p.category === category.name).length;
							return (
								<div key={category.id} className="group flex items-center gap-3 px-4 py-2.5">
									<span className="size-2 rounded-full" style={{ backgroundColor: category.color }} />
									<Symbol name={category.icon} size={16} className="text-text-secondary" />
									<span className="flex-1 font-medium">{category.name}</span>
									<span className="text-xs text-text-muted">{count}</span>
									<div className="flex gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
										<button aria-label={`Edit ${category.name}`} className="btn-icon size-7" onClick={() => setCategoryModal({ open: true, category })}>
											<Symbol name="edit" size={15} />
										</button>
										<button aria-label={`Delete ${category.name}`} className="btn-icon size-7 hover:text-danger" onClick={() => removeCategory(category)}>
											<Symbol name="delete" size={15} />
										</button>
									</div>
								</div>
							);
						})}
					</Section>

					<Section title="Data" description="Projects and settings are stored locally on this computer.">
						<Row label="Back up" hint={`${projects.length} project${projects.length === 1 ? "" : "s"} and your settings as JSON.`}>
							<button className="btn-secondary ml-auto" onClick={exportData}>
								<Symbol name="download" size={16} />
								Export
							</button>
						</Row>
						<Row label="Restore" hint="Merge a backup into your library. Nothing is deleted.">
							<button className="btn-secondary ml-auto" onClick={() => fileRef.current?.click()}>
								<Symbol name="upload" size={16} />
								Import…
							</button>
							<input
								ref={fileRef}
								type="file"
								accept="application/json,.json"
								hidden
								onChange={(e) => {
									const file = e.target.files?.[0];
									e.target.value = "";
									if (file) importData(file);
								}}
							/>
						</Row>
					</Section>

					<UpdatesSection />

					<Section title="Keyboard shortcuts">
						{SHORTCUTS.map(([keys, label]) => (
							<div key={label} className="flex items-center px-4 py-2.5">
								<span className="flex-1 text-text-secondary">{label}</span>
								<kbd className="kbd">{keys}</kbd>
							</div>
						))}
					</Section>
				</main>
			</div>

			<AddIDEModal isOpen={ideModal.open} editingIDE={ideModal.ide} onClose={() => setIdeModal({ open: false, ide: null })} onSave={saveIde} />
			<CategoryModal
				isOpen={categoryModal.open}
				category={categoryModal.category}
				existingCategories={settings.categories}
				onClose={() => setCategoryModal({ open: false, category: null })}
				onSave={saveCategory}
			/>
		</>
	);
}
