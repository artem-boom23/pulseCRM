import { api } from './client';
import { Member } from '@pulse/shared';

export const membersApi = {
  list: (search?: string) =>
    api.get<Member[]>('/members', { params: { search } }).then((r) => r.data),

  findOne: (id: string) =>
    api.get<Member>(`/members/${id}`).then((r) => r.data),

  create: (data: { fullName: string; phone: string; email?: string }) =>
    api.post<Member>('/members', data).then((r) => r.data),

  checkIn: (memberId: string) =>
    api.post(`/checkins/member/${memberId}`).then((r) => r.data),
};
