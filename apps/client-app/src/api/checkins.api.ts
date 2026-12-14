import { api } from './client';

export interface VisitRecord {
  id: string;
  enteredAt: string;
  leftAt: string | null;
  club: { id: string; name: string };
}

export const checkinsApi = {
  myHistory: (memberId: string, limit = 30) =>
    api.get<VisitRecord[]>(`/checkins/member/${memberId}/history`, { params: { limit } }).then((r) => r.data),
};
