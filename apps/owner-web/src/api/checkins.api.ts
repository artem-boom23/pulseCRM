import { api } from './client';

export interface CheckInRecord {
  id: string;
  memberId: string;
  enteredAt: string;
  leftAt?: string | null;
  member?: {
    id: string;
    fullName: string;
    phone: string;
    memberships?: { plan: { name: string }; endDate: string; visitsLeft?: number | null }[];
  };
}

export const checkinsWebApi = {
  inside: () => api.get<CheckInRecord[]>('/checkins/inside').then(r => r.data),
  checkIn: (memberId: string) => api.post<CheckInRecord>(`/checkins/member/${memberId}`).then(r => r.data),
  checkOut: (id: string) => api.post<CheckInRecord>(`/checkins/${id}/checkout`).then(r => r.data),
};
