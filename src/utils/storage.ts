import type { Project } from "../types/Project";

const STORAGE_KEY = "dockev_projects";

export function createId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function isProjectLike(value: unknown): value is Project {
  const p = value as Partial<Project> | null;
  return !!p && typeof p.id === "string" && typeof p.name === "string" && typeof p.path === "string";
}

/**
 * Normalises projects saved by older versions:
 * - "Archived" used to be stored as a category, which lost the real category → `archived` flag.
 */
export function migrateProject(project: Project): Project {
  const migrated: Project = {
    ...project,
    tags: Array.isArray(project.tags) ? project.tags : [],
    category: typeof project.category === "string" ? project.category : "",
    defaultIde: project.defaultIde || "",
  };
  if (migrated.category.toLowerCase() === "archived") {
    migrated.archived = true;
    migrated.category = "";
  }
  return migrated;
}

export const storage = {
  /**
   * Get all projects from localStorage
   */
  getProjects(): Project[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        return Array.isArray(parsed) ? parsed.map(migrateProject) : [];
      }
    } catch (error) {
      console.error("Error reading projects from localStorage:", error);
    }
    return [];
  },

  /**
   * Save all projects to localStorage
   */
  saveProjects(projects: Project[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch (error) {
      console.error("Error saving projects to localStorage:", error);
      throw error;
    }
  },

  /**
   * Add a new project
   */
  addProject(project: Project): void {
    const projects = this.getProjects();
    projects.push(project);
    this.saveProjects(projects);
  },

  /**
   * Update an existing project
   */
  updateProject(id: string, updates: Partial<Project>): void {
    const projects = this.getProjects();
    const index = projects.findIndex((p) => p.id === id);
    if (index !== -1) {
      projects[index] = { ...projects[index], ...updates };
      this.saveProjects(projects);
    }
  },

  /**
   * Delete a project
   */
  deleteProject(id: string): void {
    const projects = this.getProjects();
    const filtered = projects.filter((p) => p.id !== id);
    this.saveProjects(filtered);
  },

  /**
   * Export projects as JSON
   */
  exportProjects(): string {
    const projects = this.getProjects();
    return JSON.stringify(projects, null, 2);
  },

  /**
   * Import projects from JSON string
   */
  /** Parses + validates an export without saving it. Throws on invalid input. */
  parseProjects(jsonString: string): Project[] {
    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonString);
    } catch {
      throw new Error("The file is not valid JSON.");
    }
    if (!Array.isArray(parsed)) throw new Error("Expected a list of projects.");
    return parsed.filter(isProjectLike).map(migrateProject);
  },

  importProjects(jsonString: string): Project[] {
    try {
      const parsed = JSON.parse(jsonString);
      if (Array.isArray(parsed)) {
        const projects = parsed.filter(isProjectLike).map(migrateProject);
        this.saveProjects(projects);
        return projects;
      }
      throw new Error("Invalid projects format");
    } catch (error) {
      console.error("Error importing projects:", error);
      throw new Error("Failed to import projects. Invalid JSON format.");
    }
  },

  /**
   * Clear all projects
   */
  clearProjects(): void {
    localStorage.removeItem(STORAGE_KEY);
  },
};

