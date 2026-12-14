import { api } from './client';
import { DashboardStats } from '@pulse/shared';

export const dashboardApi = {
  stats: () => api.get<DashboardStats>('/clubs/dashboard').then((r) => r.data),
};
