import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { AuthUser } from '@pulse/shared';
import { authApi } from '../api/auth.api';
import { api, setOnSessionExpired } from '../api/client';

const storage = {
  get: async (key: string): Promise<string | null> => {
    try { return await SecureStore.getItemAsync(key); }
    catch { return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null; }
  },
  set: async (key: string, value: string): Promise<void> => {
    try { await SecureStore.setItemAsync(key, value); }
    catch { if (typeof localStorage !== 'undefined') localStorage.setItem(key, value); }
  },
  delete: async (key: string): Promise<void> => {
    try { await SecureStore.deleteItemAsync(key); }
    catch { if (typeof localStorage !== 'undefined') localStorage.removeItem(key); }
  },
};

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName: string, phone?: string, clubId?: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  loading: true,

  hydrate: async () => {
    setOnSessionExpired(() => set({ user: null }));
    try {
      const token = await storage.get('accessToken');
      if (!token) { set({ loading: false }); return; }
      const user = await authApi.me();
      set({ user, loading: false });
    } catch {
      await storage.delete('accessToken');
      set({ user: null, loading: false });
    }
  },

  login: async (email, password) => {
    const res = await authApi.login(email, password);
    await storage.set('accessToken', res.accessToken);
    await storage.set('refreshToken', res.refreshToken);
    set({ user: res.user });
  },

  register: async (email, password, fullName, phone, clubId) => {
    const res = await authApi.register({ email, password, fullName, phone, clubId });
    await storage.set('accessToken', res.accessToken);
    await storage.set('refreshToken', res.refreshToken);
    set({ user: res.user });
  },

  logout: async () => {
    try { await api.post('/auth/logout'); } catch {}
    await storage.delete('accessToken');
    await storage.delete('refreshToken');
    set({ user: null });
  },
}));
