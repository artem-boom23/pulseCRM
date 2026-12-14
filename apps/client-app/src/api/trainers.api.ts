import { api } from './client';
import { ClassSession } from '@pulse/shared';

export interface TrainerProfile {
  id: string;
  fullName: string;
  phone?: string | null;
  trainer: {
    id: string;
    specialty?: string | null;
    bio?: string | null;
    instagram?: string | null;
    telegram?: string | null;
    vk?: string | null;
    youtube?: string | null;
    workingHours?: any;
  } | null;
}

export const trainersApi = {
  list: () =>
    api.get<TrainerProfile[]>('/users/trainers').then((r) => r.data),

  schedule: (trainerId: string, clubId: string) => {
    const from = new Date().toISOString();
    const to = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    return api
      .get<ClassSession[]>('/classes/schedule', { params: { trainerId, clubId, from, to } })
      .then((r) => r.data);
  },

  bookPersonal: (trainerId: string, memberId: string, startsAt: string) =>
    api.post('/classes/personal-request', { trainerId, memberId, startsAt }).then((r) => r.data),
};
