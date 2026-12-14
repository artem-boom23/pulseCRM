import { api } from './client';

export interface ClientPlan {
  id: string;
  name: string;
  priceCents: number;
  durationDays: number;
  visitLimit: number | null;
  isActive: boolean;
}

export const plansApi = {
  list: () => api.get<ClientPlan[]>('/plans').then((r) => r.data),
};
