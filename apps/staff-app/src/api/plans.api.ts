import { api } from './client';
import { Plan } from '@pulse/shared';

export const plansApi = {
  list: () => api.get<Plan[]>('/plans').then((r) => r.data),
};
