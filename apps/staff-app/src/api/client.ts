import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// На устройстве localhost недоступен — подставь IP машины с API
export const API_URL = 'http://localhost:3001/api';

export const api = axios.create({ baseURL: API_URL });

// Колбэк, который вызовем при окончательном протухании сессии (выкинуть на логин)
let onSessionExpired: (() => void) | null = null;
export const setOnSessionExpired = (cb: () => void) => { onSessionExpired = cb; };

// SecureStore не работает в браузере — используем localStorage как fallback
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

// При 401 пробуем обновить токен и повторить запрос один раз
let refreshing: Promise<string | null> | null = null;

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status !== 401 || original._retried) {
      return Promise.reject(error);
    }
    original._retried = true;

    // Один общий refresh на все параллельные 401, чтобы не дёргать сервер пачкой
    if (!refreshing) {
      refreshing = (async () => {
        const refreshToken = await secureGet('refreshToken');
        if (!refreshToken) return null;
        try {
          const { data } = await axios.post(
            `${API_URL}/auth/refresh`, {},
            { headers: { Authorization: `Bearer ${refreshToken}` } },
          );
          await secureSet('accessToken', data.accessToken);
          await secureSet('refreshToken', data.refreshToken);
          return data.accessToken as string;
        } catch {
          return null;
        }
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
