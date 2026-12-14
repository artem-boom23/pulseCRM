import { api } from './client';
import { Club, DashboardStats } from '@pulse/shared';

export const clubsApi = {
  list: () => api.get<Club[]>('/clubs').then((r) => r.data),
  dashboard: () => api.get<DashboardStats>('/clubs/dashboard').then((r) => r.data),
  create: (data: { name: string; address?: string; timezone?: string }) =>
    api.post<Club>('/clubs', data).then((r) => r.data),
  update: (id: string, data: Partial<{ name: string; address: string; timezone: string }>) =>
    api.patch<Club>(`/clubs/${id}`, data).then((r) => r.data),
};
