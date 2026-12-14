import { api } from './client';
import { ClassSession } from '@pulse/shared';

export const classesApi = {
  schedule: (memberId?: string, from?: string, to?: string, clubId?: string) =>
    api.get<ClassSession[]>('/classes/schedule', { params: { memberId, from, to, clubId } }).then((r) => r.data),

  book: (sessionId: string, memberId: string) =>
    api.post(`/classes/sessions/${sessionId}/book/${memberId}`).then((r) => r.data),

  cancel: (bookingId: string) =>
    api.delete(`/classes/bookings/${bookingId}`).then((r) => r.data),
};
