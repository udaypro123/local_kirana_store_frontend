import api from '@/shared/api/axios';

export const getAdminStats = () => api.get('/admin/stats');
export const getAdminActivities = () => api.get('/admin/activities');
export const listBusinessOwners = (params, signal) => (
  api.get('/admin/business-owners', { params, signal })
);
export const getBusinessOwner = (id) => api.get(`/admin/business-owners/${id}`);
export const listUsers = (params, signal) => api.get('/admin/users', { params, signal });
export const getUserDetails = (id) => api.get(`/admin/users/${id}`);
export const setUserBlocked = (id, blocked) => api.patch(`/admin/users/${id}/block`, { blocked });
export const createBusinessOwner = (owner) => api.post('/auth/create-account', {
  ...owner,
  accountType: 'shopowner'
});
export const toggleBusinessOwnerBlock = (id) => api.put(`/admin/business-owners/${id}/block`);
export const deleteBusinessOwner = (id) => api.delete(`/admin/business-owners/${id}`);
export const listBusinessCategories = () => api.get('/business-categories');
export const listAllBusinessCategories = () => api.get('/business-categories/all');
export const createBusinessCategory = (category) => api.post('/business-categories', category);
export const updateBusinessCategory = (id, updates) => (
  api.put(`/business-categories/${id}`, updates)
);
export const deleteBusinessCategory = (id) => api.delete(`/business-categories/${id}`);
export const seedBusinessCategories = () => api.post('/business-categories/seed');
export const listShopkeeperRequests = (params, signal) => (
  api.get('/shopkeeper-requests', { params, signal })
);
export const updateShopkeeperRequest = (id, status, reviewNote = '') => (
  api.patch(`/shopkeeper-requests/${id}/status`, { status, reviewNote })
);
