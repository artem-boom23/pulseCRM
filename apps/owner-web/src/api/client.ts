import axios from 'axios';

export const API = 'http://localhost:3001/api';

export const api = axios.create({ baseURL: API });

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('accessToken');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

let refreshing: Promise<string | null> | null = null;

api.interceptors.response.use(
  (r) => r,
  async (err) => {
    const orig = err.config;
    if (err.response?.status !== 401 || orig._retried) return Promise.reject(err);

    // Если токена не было изначально — это не протухший токен, а неверный пароль.
    // Не пытаемся рефрешить, просто пробрасываем ошибку.
    const hadToken = !!localStorage.getItem('accessToken');
    if (!hadToken) return Promise.reject(err);

    orig._retried = true;
    if (!refreshing) {
      refreshing = (async () => {
        const rt = localStorage.getItem('refreshToken');
        if (!rt) return null;
        try {
          const { data } = await axios.post(`${API}/auth/refresh`, {}, {
            headers: { Authorization: `Bearer ${rt}` },
          });
          localStorage.setItem('accessToken', data.accessToken);
          localStorage.setItem('refreshToken', data.refreshToken);
          return data.accessToken as string;
        } catch { return null; }
      })();
    }
    const token = await refreshing; refreshing = null;
    if (!token) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      window.location.href = '/';
      return Promise.reject(err);
    }
    orig.headers.Authorization = `Bearer ${token}`;
    return api(orig);
  },
);
