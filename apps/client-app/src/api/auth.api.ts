import { api } from './client';
import { LoginResponse } from '@pulse/shared';

export interface PublicClub { id: string; name: string; address: string | null }

export const authApi = {
  login: (email: string, password: string) =>
    api.post<LoginResponse>('/auth/login', { email, password }).then((r) => r.data),

  register: (data: { email: string; password: string; fullName: string; phone?: string; clubId?: string }) =>
    api.post<LoginResponse>('/auth/register', { ...data, role: 'CLIENT' }).then((r) => r.data),

  clubs: () => api.get<PublicClub[]>('/auth/clubs').then((r) => r.data),

  me: () => api.get('/auth/me').then((r) => r.data),
};
