import { api } from './client';
import { Member } from '@pulse/shared';

export const membersApi = {
  list: (search?: string, club?: string) =>
    api.get<Member[]>('/members', { params: { search, club } }).then((r) => r.data),
  get: (id: string) => api.get<Member>(`/members/${id}`).then((r) => r.data),
  create: (data: { fullName: string; phone: string; email?: string }) =>
    api.post<Member>('/members', data).then((r) => r.data),
  update: (id: string, data: Partial<{ fullName: string; phone: string; email: string; notes: string }>) =>
    api.patch<Member>(`/members/${id}`, data).then((r) => r.data),
};
