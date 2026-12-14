import { api } from './client';

export interface CheckInRecord {
  id: string;
  enteredAt: string;
  leftAt: string | null;
  member: {
    id: string;
    fullName: string;
    phone: string;
    memberships: { plan: { name: string }; endDate: string; visitsLeft: number | null }[];
  };
}

export const checkinsApi = {
  checkIn: (memberId: string) =>
    api.post<CheckInRecord>(`/checkins/member/${memberId}`).then((r) => r.data),

  checkOut: (checkInId: string) =>
    api.post(`/checkins/${checkInId}/checkout`).then((r) => r.data),

  whoIsInside: () =>
    api.get<CheckInRecord[]>('/checkins/inside').then((r) => r.data),

  todayStats: () =>
    api.get<{ checkInsToday: number }>('/checkins/today').then((r) => r.data),

  history: (memberId: string) =>
    api.get(`/checkins/member/${memberId}/history`).then((r) => r.data),
};
