import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const client = axios.create({ baseURL });

const TOKEN_KEY = 'ascenderp_token';

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// The backend has no custom AuthenticationEntryPoint, so Spring Security
// returns 403 for BOTH "not logged in / bad token" and "logged in but
// wrong role". We tell those apart on the client by checking whether the
// stored token is missing or expired.
export function isTokenExpired(token) {
  if (!token) return true;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    if (!payload.exp) return false;
    return Date.now() >= payload.exp * 1000;
  } catch {
    return true;
  }
}

let unauthorizedHandler = null;
export function registerUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    if (status === 401 || status === 403) {
      const token = localStorage.getItem(TOKEN_KEY);
      const sessionExpired = isTokenExpired(token);
      if (unauthorizedHandler) {
        unauthorizedHandler({ status, sessionExpired });
      }
    }
    return Promise.reject(error);
  }
);

export const TOKEN_STORAGE_KEY = TOKEN_KEY;
export default client;
