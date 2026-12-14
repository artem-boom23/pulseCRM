import { api } from './client';

export type LeadStage = 'NEW' | 'NO_RESPONSE' | 'FIRST_CONTACT' | 'TRIAL' | 'CONVERTED' | 'DECLINED';
export type LeadSource = 'APP' | 'WHATSAPP' | 'TELEGRAM' | 'INSTAGRAM' | 'VK' | 'PHONE' | 'WALK_IN' | 'OTHER';

export interface Lead {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  source: LeadSource;
  stage: LeadStage;
  notes?: string;
  managerId?: string;
  manager?: { id: string; fullName: string };
  createdAt: string;
  updatedAt: string;
}

export const leadsApi = {
  all: () => api.get<Lead[]>('/leads').then(r => r.data),
  create: (body: { name: string; phone?: string; source?: LeadSource; notes?: string; managerId?: string }) =>
    api.post<Lead>('/leads', body).then(r => r.data),
  updateStage: (id: string, stage: LeadStage) =>
    api.patch<Lead>(`/leads/${id}/stage`, { stage }).then(r => r.data),
  update: (id: string, body: Partial<Lead>) =>
    api.patch<Lead>(`/leads/${id}`, body).then(r => r.data),
  remove: (id: string) => api.delete(`/leads/${id}`),
};
