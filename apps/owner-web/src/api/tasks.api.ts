import { api } from './client';

export interface Task {
  id: string;
  title: string;
  description?: string | null;
  isDone: boolean;
  dueDate?: string | null;
  createdAt: string;
  author?: { id: string; fullName: string } | null;
  assignee?: { id: string; fullName: string } | null;
}

export const tasksApi = {
  all: (params?: { done?: boolean }) =>
    api.get<Task[]>('/tasks', { params }).then(r => r.data),
  create: (body: { assigneeId: string; title: string; description?: string; dueDate?: string }) =>
    api.post<Task>('/tasks', body).then(r => r.data),
  toggle: (id: string) => api.patch<Task>(`/tasks/${id}/toggle`).then(r => r.data),
  reschedule: (id: string, dueDate: string | null) =>
    api.patch<Task>(`/tasks/${id}`, { dueDate }).then(r => r.data),
  remove: (id: string) => api.delete(`/tasks/${id}`),
};
