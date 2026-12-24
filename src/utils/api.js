import axios from 'axios';
import { getToken, removeToken, removeUser } from './storage';
import { supabase, supabaseEnabled, supabaseUrl } from './supabase';

const API_URL = supabaseEnabled
  ? (process.env.REACT_APP_SUPABASE_API_URL || `${supabaseUrl}/functions/v1/api`)
  : (process.env.REACT_APP_API_URL || 'http://localhost:5000/api');

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(async (config) => {
  const token = await getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // A 401 on the login screens just means "wrong password"; keep the page so the message shows.
    // Anywhere else it means the session ended (expired, or an employee account was disabled).
    const isAuthCall = String(error.config?.url || '').startsWith('/auth/');
    const status = error.response?.status;
    // The server answers 403 "Invalid token." when the saved token can't be verified (signed with a
    // different secret, from another server, or damaged). It will never work again, so treat it as a
    // finished session instead of showing the raw error on every screen.
    const badToken = status === 403 && error.response?.data?.error === 'Invalid token.';
    if ((status === 401 || badToken) && !isAuthCall) {
      await removeToken();
      await removeUser();
      if (supabaseEnabled) {
        const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
        if (signOutError) console.error('Could not clear the Supabase session:', signOutError);
      }
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  verifyEmail: (data) => api.post('/auth/verify-email', data),
  resendCode: (data) => api.post('/auth/resend-code', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  login: (data) => api.post('/auth/login', data),
  staffLogin: (data) => api.post('/auth/staff-login', data),
};

export const transactionsAPI = {
  getAll: () => api.get('/transactions'),
  parse: (message) => api.post('/transactions/parse', { message }),
  updateCategory: (id, category) => api.put(`/transactions/${id}/category`, { category }),
  delete: (id) => api.delete(`/transactions/${id}`),
  getSummary: (period = 'month') => api.get('/transactions/summary', { params: { period } }),
};

export const insightsAPI = {
  getInsights: (period = 'month') => api.get('/insights', { params: { period } }),
  getAnomalies: () => api.get('/insights/anomalies'),
};

export default api;