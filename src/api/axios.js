import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8080',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const isAuthCheckOrLogin =
      url.includes('/api/auth/me') ||
      url.includes('/api/auth/login') ||
      url.includes('/api/auth/admin/login') ||
      url.includes('/api/auth/register') ||
      url.includes('/api/auth/admin/register');

    if (status === 401 && !isAuthCheckOrLogin) {
      window.dispatchEvent(new CustomEvent('stepora:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export default api;
