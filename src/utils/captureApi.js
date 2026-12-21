import api from './api';
import { photoToJpegBase64 } from './imageUtils';

/** Field descriptors the server needs: name, label, type and (for selects) options. Passwords are never offered. */
export const toDescriptors = (fields) => (fields || [])
    .filter((f) => f && f.name && !f.hidden && f.type !== 'password')
    .map((f) => ({
        name: f.name,
        label: f.label || f.name,
        type: ['text', 'number', 'date', 'tel', 'email', 'select', 'textarea', 'checkbox'].includes(f.type) ? f.type : 'text',
        ...(f.type === 'select' ? { options: (f.options || []).map((o) => ({ value: String(o.value ?? ''), label: String(o.label ?? o.value ?? '') })) } : {}),
    }));

const explain = (err) => {
    const data = err?.response?.data;
    if (data?.error) return Object.assign(new Error(data.error), { code: data.code });
    if (err?.message === 'Network Error') return new Error('No connection. Scanning needs the internet.');
    return err instanceof Error ? err : new Error('Could not read that. Please try again.');
};

export async function extractFromPhoto(file, { fields, kind = 'form', hint = '' } = {}) {
    const photo = await photoToJpegBase64(file);
    try {
        const res = await api.post('/capture/extract', {
            source: 'image', kind, hint, image: photo.data, media_type: photo.media_type,
            fields: kind === 'form' ? toDescriptors(fields) : undefined,
        });
        return res.data;
    } catch (err) { throw explain(err); }
}

export async function extractFromSpeech(text, { fields, kind = 'form', hint = '', locale = 'en' } = {}) {
    try {
        const res = await api.post('/capture/extract', {
            source: 'text', kind, hint, text, locale, fields: kind === 'form' ? toDescriptors(fields) : undefined,
        });
        return res.data;
    } catch (err) { throw explain(err); }
}

/** ['hay', 'layers_mash'] -> [{ value: 'hay', label: 'hay' }, { value: 'layers_mash', label: 'layers mash' }] */
export const choices = (list) => list.map((v) => ({ value: v, label: String(v).replace(/_/g, ' ') }));

/**
 * Captured values -> what forms that keep everything as text expect. `totals` is a list of
 * [a, b, target]: when a and b were captured but target was not, target = a x b (e.g. quantity x unit cost).
 */
export const asStrings = (values, totals = []) => {
    const out = {};
    Object.entries(values || {}).forEach(([k, v]) => { out[k] = typeof v === 'boolean' ? v : String(v); });
    totals.forEach(([a, b, target]) => {
        if (out[target] === undefined && out[a] !== undefined && out[b] !== undefined) {
            const t = Number(out[a]) * Number(out[b]);
            if (Number.isFinite(t) && t > 0) out[target] = String(Math.round(t * 100) / 100);
        }
    });
    return out;
};
