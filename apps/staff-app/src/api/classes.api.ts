import { api } from './client';
import { ClassSession, BookingStatus } from '@pulse/shared';

export interface RosterEntry {
  id: string;
  status: BookingStatus;
  member: { id: string; fullName: string; phone: string };
}

export const classesApi = {
  schedule: (from?: string, to?: string, memberId?: string, type?: string, trainerId?: string) =>
    api
      .get<ClassSession[]>('/classes/schedule', { params: { from, to, memberId, type, trainerId } })
      .then((r) => r.data),

  roster: (sessionId: string) =>
    api.get<RosterEntry[]>(`/classes/sessions/${sessionId}/roster`).then((r) => r.data),

  book: (sessionId: string, memberId: string) =>
    api.post(`/classes/sessions/${sessionId}/book/${memberId}`).then((r) => r.data),

  cancel: (bookingId: string) =>
    api.delete(`/classes/bookings/${bookingId}`).then((r) => r.data),

  markAttended: (bookingId: string) =>
    api.patch(`/classes/bookings/${bookingId}/attend`).then((r) => r.data),
};
