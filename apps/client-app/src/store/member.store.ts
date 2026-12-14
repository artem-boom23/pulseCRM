import { create } from 'zustand';
import { memberApi, MyMember } from '../api/member.api';

interface MemberState {
  member: MyMember | null;
  loading: boolean;
  fetched: boolean;
  fetch: () => Promise<void>;
  clear: () => void;
}

export const useMember = create<MemberState>((set) => ({
  member: null,
  loading: false,
  fetched: false,

  fetch: async () => {
    set({ loading: true });
    try {
      const member = await memberApi.me();
      set({ member, loading: false, fetched: true });
    } catch {
      set({ member: null, loading: false, fetched: true });
    }
  },

  clear: () => set({ member: null, loading: false, fetched: false }),
}));
