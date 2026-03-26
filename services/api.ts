import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// Production: set EXPO_PUBLIC_API_URL in your .env (e.g. https://your-app.onrender.com/api)
// Development: falls back to LAN IP for physical device testing
const LAN_IP = '10.248.169.51'; // update with `ipconfig` if changed
const BASE_URL = process.env.EXPO_PUBLIC_API_URL
  || (Platform.OS === 'web' ? 'http://localhost:5000/api' : `http://${LAN_IP}:5000/api`);

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use(async (config) => {
  try {
    const token = await SecureStore.getItemAsync('authToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch { }
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await SecureStore.deleteItemAsync('authToken');
    }
    return Promise.reject(error);
  }
);

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data: any) => api.post('/auth/register', data),
  verifyEmailOtp: (data: any) => api.post('/auth/verify-email-otp', data),
  verifyPhoneOtp: (data: any) => api.post('/auth/verify-phone-otp', data),
  login: (data: any) => api.post('/auth/login', data),
  resendOtp: (data: any) => api.post('/auth/resend-otp', data),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data: any) => api.put('/auth/profile', data),
  changePassword: (data: any) => api.put('/auth/change-password', data),
};

// ─── Documents ────────────────────────────────────────────────────────────────
export const documentsAPI = {
  getAll: (params?: any) => api.get('/documents', { params }),
  getOne: (id: string) => api.get(`/documents/${id}`),
  create: (data: FormData) => api.post('/documents', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id: string, data: any) => api.put(`/documents/${id}`, data),
  delete: (id: string) => api.delete(`/documents/${id}`),
  getCategories: () => api.get('/documents/categories'),
  getStats: () => api.get('/documents/stats'),
};

// ─── Nominees ─────────────────────────────────────────────────────────────────
export const nomineesAPI = {
  getAll: () => api.get('/nominees'),
  add: (data: any) => api.post('/nominees', data),
  update: (id: string, data: any) => api.put(`/nominees/${id}`, data),
  remove: (id: string) => api.delete(`/nominees/${id}`),
  assignDocuments: (id: string, documentIds: string[]) => api.post(`/nominees/${id}/assign-documents`, { documentIds }),
  getDocuments: (id: string) => api.get(`/nominees/${id}/documents`),
  /** Called by a logged-in nominee to get the vault owner's assigned docs */
  getMyDocuments: () => api.get('/nominees/my-documents'),
};

// ─── Dead Man's Switch ────────────────────────────────────────────────────────
export const switchAPI = {
  getSettings: () => api.get('/switch/settings'),
  updateSettings: (data: any) => api.put('/switch/settings', data),
  checkIn: () => api.post('/switch/checkin'),
  testTrigger: () => api.post('/switch/test-trigger'), // 🧪 sends nominee emails immediately for testing
};


// ─── Emergency Access ─────────────────────────────────────────────────────────
export const emergencyAPI = {
  request: (data: any) => api.post('/emergency/request', data),
  getAll: () => api.get('/emergency'),
  resolve: (id: string, action: 'approve' | 'reject') => api.put(`/emergency/${id}/resolve`, { action }),
};

// ─── Secrets / Diary ─────────────────────────────────────────────────────────
export const secretsAPI = {
  getAll: (params?: any) => api.get('/secrets', { params }),
  getOne: (id: string) => api.get(`/secrets/${id}`),
  create: (data: any) => api.post('/secrets', data),
  update: (id: string, data: any) => api.put(`/secrets/${id}`, data),
  delete: (id: string) => api.delete(`/secrets/${id}`),
};

// ─── Prescriptions ────────────────────────────────────────────────────────────
export const prescriptionsAPI = {
  getAll: (params?: any) => api.get('/prescriptions', { params }),
  getOne: (id: string) => api.get(`/prescriptions/${id}`),
  create: (data: any) => api.post('/prescriptions', data),
  update: (id: string, data: any) => api.put(`/prescriptions/${id}`, data),
  delete: (id: string) => api.delete(`/prescriptions/${id}`),
};

// ─── Doctors ──────────────────────────────────────────────────────────────────
export const doctorsAPI = {
  getAll: () => api.get('/doctors'),
  getOne: (id: string) => api.get(`/doctors/${id}`),
  create: (data: any) => api.post('/doctors', data),
  update: (id: string, data: any) => api.put(`/doctors/${id}`, data),
  delete: (id: string) => api.delete(`/doctors/${id}`),
};

// ─── Medical Reports ──────────────────────────────────────────────────────────
export const medicalReportsAPI = {
  getAll: (params?: any) => api.get('/medical-reports', { params }),
  getOne: (id: string) => api.get(`/medical-reports/${id}`),
  create: (data: FormData) => api.post('/medical-reports', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id: string, data: any) => api.put(`/medical-reports/${id}`, data),
  delete: (id: string) => api.delete(`/medical-reports/${id}`),
};

// ─── Expenses ─────────────────────────────────────────────────────────────────
export const expensesAPI = {
  getAll: (params?: any) => api.get('/expenses', { params }),
  getStats: (params?: any) => api.get('/expenses/stats', { params }),
  getOne: (id: string) => api.get(`/expenses/${id}`),
  create: (data: any) => api.post('/expenses', data),
  update: (id: string, data: any) => api.put(`/expenses/${id}`, data),
  delete: (id: string) => api.delete(`/expenses/${id}`),
};

export default api;
