import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

export const API_URL = 'http://localhost:3001/api';

export const api = axios.create({ baseURL: API_URL });

let onSessionExpired: (() => void) | null = null;
export const setOnSessionExpired = (cb: () => void) => { onSessionExpired = cb; };

const secureGet = async (key: string): Promise<string | null> => {
  try { return await SecureStore.getItemAsync(key); }
  catch { return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null; }
};
const secureSet = async (key: string, value: string): Promise<void> => {
  try { await SecureStore.setItemAsync(key, value); }
  catch { if (typeof localStorage !== 'undefined') localStorage.setItem(key, value); }
};
const secureDelete = async (key: string): Promise<void> => {
  try { await SecureStore.deleteItemAsync(key); }
  catch { if (typeof localStorage !== 'undefined') localStorage.removeItem(key); }
};

api.interceptors.request.use(async (config) => {
  const token = await secureGet('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing: Promise<string | null> | null = null;

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status !== 401 || original._retried) return Promise.reject(error);
    original._retried = true;

    if (!refreshing) {
      refreshing = (async () => {
        const rt = await secureGet('refreshToken');
        if (!rt) return null;
        try {
          const { data } = await axios.post(`${API_URL}/auth/refresh`, {}, {
            headers: { Authorization: `Bearer ${rt}` },
          });
          await secureSet('accessToken', data.accessToken);
          await secureSet('refreshToken', data.refreshToken);
          return data.accessToken as string;
        } catch { return null; }
      })();
    }

    const newToken = await refreshing;
    refreshing = null;

    if (!newToken) {
      await secureDelete('accessToken');
      await secureDelete('refreshToken');
      onSessionExpired?.();
      return Promise.reject(error);
    }

    original.headers.Authorization = `Bearer ${newToken}`;
    return api(original);
  },
);
