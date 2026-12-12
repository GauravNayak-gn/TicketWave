import axios from 'axios';

const TOKEN_KEY = 'ticketwave.token';

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/**
 * One axios instance for the whole app. The Vite dev server proxies /api to
 * the Express backend, so every request stays same-origin.
 */
export const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    // A 401 means our stored token is gone/expired — drop it so the UI
    // falls back to the logged-out state.
    if (error.response?.status === 401) {
      tokenStorage.clear();
    }
    return Promise.reject(error);
  },
);

/** Extract a human-readable message from any API failure. */
export function apiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === 'string') return message;
    return error.message;
  }
  return 'Something went wrong. Please try again.';
}
