import { Project, CreateProjectRequest } from "@/types/project";
import { apiGet, apiPost, apiPut, apiDelete } from "./client";

export function listProjects(): Promise<Project[]> {
  return apiGet<Project[]>("/projects");
}

export function getProject(id: string): Promise<Project> {
  return apiGet<Project>(`/projects/${id}`);
}

export function createProject(req: CreateProjectRequest): Promise<Project> {
  return apiPost<Project>("/projects", req);
}

export function updateProject(id: string, project: Project): Promise<Project> {
  return apiPut<Project>(`/projects/${id}`, project);
}

export function deleteProject(id: string): Promise<void> {
  return apiDelete(`/projects/${id}`);
}

export function saveProject(id: string, project: Project): Promise<void> {
  return apiPost(`/projects/${id}/save`, project);
}

export function autosaveProject(id: string, project: Project): Promise<void> {
  return apiPost(`/projects/${id}/autosave`, project);
}

export function getProjectHistory(id: string): Promise<{ id: string; timestamp: string; file_path: string }[]> {
  return apiGet(`/projects/${id}/history`);
}

export function getRecentProjects(): Promise<{ id: string; name: string; opened_at: string }[]> {
  return apiGet("/projects/recent");
}

export function restoreAutosave(id: string, filePath: string): Promise<import("@/types/project").Project> {
  return apiPost(`/projects/${id}/restore`, { file_path: filePath });
}
