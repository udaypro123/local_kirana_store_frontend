import axios from 'axios';
import backendOrigin from './backendOrigin';

const apiBaseUrl = import.meta.env.DEV
  ? '/api'
  : backendOrigin
    ? `${backendOrigin}/api`
    : '/api';

const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest'
  }
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isSessionProbe = error.config?.url?.endsWith('/auth/me');
    if (error.response?.status === 401 && !isSessionProbe) {
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
