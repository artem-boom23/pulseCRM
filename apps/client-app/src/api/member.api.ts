import { api } from './client';

export interface MyMember {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  homeClub: { id: string; name: string } | null;
  memberships: {
    id: string;
    status: string;
    endDate: string;
    visitsLeft: number | null;
    plan: { name: string; priceCents: number; durationDays: number; visitLimit: number | null };
  }[];
}

export const memberApi = {
  me: () => api.get<MyMember>('/members/me').then((r) => r.data),
};
