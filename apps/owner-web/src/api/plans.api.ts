import { api } from './client';
import { Plan } from '@pulse/shared';

export const plansApi = {
  list: (includeInactive = false) =>
    api.get<Plan[]>('/plans', { params: { all: includeInactive } }).then((r) => r.data),
  create: (data: { name: string; priceCents: number; durationDays: number; visitLimit?: number }) =>
    api.post<Plan>('/plans', data).then((r) => r.data),
  update: (id: string, data: Partial<{ name: string; priceCents: number; durationDays: number; visitLimit: number; isActive: boolean }>) =>
    api.patch<Plan>(`/plans/${id}`, data).then((r) => r.data),
  deactivate: (id: string) => api.delete(`/plans/${id}`),
};
