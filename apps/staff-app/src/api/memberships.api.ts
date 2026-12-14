import { api } from './client';
import { Membership } from '@pulse/shared';

export const membershipsApi = {
  byMember: (memberId: string) =>
    api.get<Membership[]>(`/memberships/member/${memberId}`).then((r) => r.data),

  assign: (memberId: string, planId: string) =>
    api.post<Membership>(`/memberships/member/${memberId}/assign`, { planId }).then((r) => r.data),

  freeze: (id: string, until: string) =>
    api.post(`/memberships/${id}/freeze`, { until }).then((r) => r.data),

  unfreeze: (id: string) =>
    api.post(`/memberships/${id}/unfreeze`).then((r) => r.data),

  extend: (id: string, days: number) =>
    api.post(`/memberships/${id}/extend`, { days }).then((r) => r.data),
};
