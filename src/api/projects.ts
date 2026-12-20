import { apiFetch } from './client';
import type { PriorityLevel, Project, WorkStatus } from '../types/project';

export interface CreateProjectRequest {
  name: string;
  category: string;
  status?: WorkStatus;
  priority?: PriorityLevel;
  dueDate?: string;
  description?: string;
  code?: string;
}

export function fetchProjects(): Promise<Project[]> {
  return apiFetch<Project[]>('/projects');
}

export function createProjectApi(payload: CreateProjectRequest): Promise<Project> {
  return apiFetch<Project>('/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}
