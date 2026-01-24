import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
};

// Users API
export const usersAPI = {
  getAll: (role) => api.get('/users', { params: { role } }),
};

// Leads API
export const leadsAPI = {
  create: (data) => api.post('/leads', data),
  getAll: (params) => api.get('/leads', { params }),
  getById: (id) => api.get(`/leads/${id}`),
  update: (id, data) => api.patch(`/leads/${id}`, data),
  delete: (id) => api.delete(`/leads/${id}`),
};

// AI Scanner API
export const aiAPI = {
  analyzeRoof: (data) => api.post('/ai/analyze-roof', data),
  generatePanelImage: (data) => api.post('/ai/generate-panel-image', data),
};

// Estimates API
export const estimatesAPI = {
  create: (data) => api.post('/estimates', data),
  getAll: (params) => api.get('/estimates', { params }),
  getById: (id) => api.get(`/estimates/${id}`),
};

// RFQ API
export const rfqAPI = {
  create: (data) => api.post('/rfqs', data),
  getAll: (params) => api.get('/rfqs', { params }),
  getById: (id) => api.get(`/rfqs/${id}`),
  close: (id) => api.patch(`/rfqs/${id}/close`),
};

// Bids API
export const bidsAPI = {
  create: (data) => api.post('/bids', data),
  getAll: (params) => api.get('/bids', { params }),
  accept: (id) => api.patch(`/bids/${id}/accept`),
};

// Tasks API
export const tasksAPI = {
  create: (data) => api.post('/tasks', data),
  getAll: (params) => api.get('/tasks', { params }),
  updateStatus: (id, status) => api.patch(`/tasks/${id}/status?status=${status}`),
};

// Engineering API
export const engineeringAPI = {
  createDesign: (data) => api.post('/engineering/design', data),
  getDesigns: (params) => api.get('/engineering/designs', { params }),
  getDesignById: (id) => api.get(`/engineering/designs/${id}`),
};

// Tickets API
export const ticketsAPI = {
  create: (data) => api.post('/tickets', data),
  getAll: (params) => api.get('/tickets', { params }),
  respond: (id, message) => api.post(`/tickets/${id}/respond?message=${encodeURIComponent(message)}`),
  close: (id) => api.patch(`/tickets/${id}/close`),
};

// Vendor Ratings API
export const ratingsAPI = {
  create: (data) => api.post('/vendor-ratings', data),
  getByVendor: (vendorId) => api.get(`/vendor-ratings/${vendorId}`),
};

// Dashboard Stats API
export const statsAPI = {
  getDashboard: () => api.get('/stats/dashboard'),
};

export default api;
