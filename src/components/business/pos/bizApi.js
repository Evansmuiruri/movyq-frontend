import api from '../../../utils/api';

// Thin wrapper so every POS screen talks to /api/business/:id/... the same way.
export const bizApi = (businessId) => {
    const base = `/business/${businessId}`;
    return {
        get: (path, params) => api.get(`${base}${path}`, { params }).then((r) => r.data),
        post: (path, body) => api.post(`${base}${path}`, body).then((r) => r.data),
        put: (path, body) => api.put(`${base}${path}`, body).then((r) => r.data),
        del: (path) => api.delete(`${base}${path}`).then((r) => r.data)
    };
};

export const errMsg = (err, fallback = 'Something went wrong') => err?.response?.data?.error || fallback;

// Server timestamps are UTC ("YYYY-MM-DD HH:MM:SS"); show them in the device's local time.
export const parseServerDate = (value) => {
    if (!value) return null;
    const d = new Date(String(value).includes('T') ? value : `${String(value).replace(' ', 'T')}Z`);
    return isNaN(d) ? null : d;
};

export const formatDateTime = (value) => {
    const d = parseServerDate(value);
    return d ? d.toLocaleString('en-KE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
};

export const localDateStr = (offsetDays = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
