import { api } from './client';

export interface StaffMember {
  id: string;
  email: string;
  fullName: string;
  role: string;
  isActive: boolean;
  phone?: string;
  jobTitle?: string;
  description?: string;
  sortOrder: number;
  club: { id: string; name: string } | null;
}

export const staffApi = {
  list: () => api.get<StaffMember[]>('/users').then((r) => r.data),
  invite: (data: { email: string; fullName: string; role: string; clubId?: string }) =>
    api.post('/users/invite', data).then((r) => r.data),
  update: (id: string, data: Partial<Pick<StaffMember, 'fullName' | 'phone' | 'jobTitle' | 'description' | 'sortOrder' | 'role'>>) =>
    api.patch(`/users/${id}`, data).then((r) => r.data),
  deactivate: (id: string) => api.patch(`/users/${id}/deactivate`).then((r) => r.data),
  activate: (id: string) => api.patch(`/users/${id}/activate`).then((r) => r.data),
};
