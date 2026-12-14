import { api } from './client';
import { ClassSession } from '@pulse/shared';

export interface RosterEntry {
  id: string;
  status: 'BOOKED' | 'ATTENDED' | 'CANCELLED';
  member: { id: string; fullName: string; phone: string };
}

export const classesApi = {
  schedule: (from?: string, to?: string) =>
    api.get<ClassSession[]>('/classes/schedule', { params: { from, to } }).then((r) => r.data),
  roster: (sessionId: string) =>
    api.get<RosterEntry[]>(`/classes/sessions/${sessionId}/roster`).then((r) => r.data),
  create: (data: { title: string; startsAt: string; endsAt: string; capacity: number; trainerId?: string }) =>
    api.post<ClassSession>('/classes/sessions', data).then((r) => r.data),
  update: (id: string, data: Partial<{ title: string; startsAt: string; endsAt: string; capacity: number; trainerId: string }>) =>
    api.patch(`/classes/sessions/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/classes/sessions/${id}`),
};
