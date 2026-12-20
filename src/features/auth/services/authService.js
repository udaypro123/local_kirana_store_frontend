import api from '@/shared/api/axios';

export const getCurrentUser = () => api.get('/auth/me');
export const login = (credentials) => api.post('/auth/login', credentials);
export const register = (account) => api.post('/auth/register', account);
export const updateLocation = (location) => api.post('/auth/location', location);
export const updateShopLocation = (location) => api.post('/shop/location', location);
export const logout = () => api.post('/auth/logout');
export const deleteAccount = () => api.delete('/auth/account');
