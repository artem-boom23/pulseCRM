import { api } from './client';

export const membershipsApi = {
  byMember: (memberId: string) =>
    api.get(`/memberships/member/${memberId}`).then((r) => r.data),

  freeze: (id: string, until: string) =>
    api.post(`/memberships/${id}/freeze`, { until }).then((r) => r.data),

  unfreeze: (id: string) =>
    api.post(`/memberships/${id}/unfreeze`).then((r) => r.data),
};
