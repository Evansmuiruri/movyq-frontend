import React, { useState } from 'react';
import Button from './Button';
import Input from './Input';
import CaptureBar from './CaptureBar';
import VoiceButton from './VoiceButton';
import { dictationToValue } from '../../utils/speech';

/**
 * Small config-driven form used by the POS and livestock screens.
 * fields: [{ name, label, type: text|number|date|tel|email|select|textarea|checkbox,
 *            options: [{value,label}], required, placeholder, half, step, hint }]
 * onSubmit(values) may return a promise; thrown errors are shown inside the form.
 * capture: { hint } adds the "Take photo / Upload photo / Speak" bar, which pre-fills the fields for checking.
 */
const FieldsForm = ({ fields, initial = {}, onSubmit, onCancel, submitLabel = 'Save', busyLabel = 'Saving...', capture = null }) => {
    const [values, setValues] = useState(() => {
        const v = {};
        fields.forEach((f) => {
            const start = initial[f.name];
            v[f.name] = f.type === 'checkbox' ? (start === undefined ? !!f.defaultChecked : !!start) : (start ?? f.default ?? '');
        });
        return v;
    });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const set = (name, value) => setValues((prev) => ({ ...prev, [name]: value }));

    // Values from a photo or voice entry: only known, visible fields are accepted
    const applyCaptured = (result) => {
        const allowed = new Set(fields.filter((f) => !f.hidden && f.type !== 'password').map((f) => f.name));
        setValues((prev) => {
            const next = { ...prev };
            Object.entries(result.values || {}).forEach(([name, v]) => { if (allowed.has(name)) next[name] = v; });
            return next;
        });
    };

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        const out = {};
        fields.forEach((f) => {
            const raw = values[f.name];
            if (f.type === 'checkbox') out[f.name] = raw;
            else if (f.type === 'number') out[f.name] = raw === '' ? undefined : Number(raw);
            else if (f.type === 'password') out[f.name] = raw; // never trim: spaces can be part of a password
            else out[f.name] = typeof raw === 'string' ? raw.trim() : raw;
        });
        try {
            await onSubmit(out);
        } catch (err) {
            setError(err?.response?.data?.error || err?.message || 'Could not save');
            setBusy(false);
        }
    };

    const renderField = (f) => {
        const common = { name: f.name, value: values[f.name], required: f.required, placeholder: f.placeholder };
        if (f.type === 'select') {
            return (
                <div style={{ marginBottom: '16px' }}>
                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>
                        {f.label} {f.required && <span style={{ color: 'var(--danger)' }}>*</span>}
                    </label>
                    <select {...common} className="input" style={{ appearance: 'auto' }} onChange={(e) => set(f.name, e.target.value)}>
                        {(f.options || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                </div>
            );
        }
        if (f.type === 'textarea') {
            return (
                <div style={{ marginBottom: '16px' }}>
                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>{f.label}</label>
                    <div className="input-with-voice">
                        <textarea {...common} className="input" rows={2} onChange={(e) => set(f.name, e.target.value)} />
                        <VoiceButton label={`Speak ${f.label}`} onText={(text, { locale }) => {
                            const next = dictationToValue(text, { current: values[f.name], locale });
                            if (next !== null) set(f.name, next);
                        }} />
                    </div>
                </div>
            );
        }
        if (f.type === 'checkbox') {
            return (
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', fontSize: '14px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={!!values[f.name]} onChange={(e) => set(f.name, e.target.checked)} />
                    {f.label}
                </label>
            );
        }
        return (
            <Input
                label={f.label}
                type={f.type || 'text'}
                {...common}
                step={f.type === 'number' ? (f.step || 'any') : undefined}
                min={f.type === 'number' ? (f.min ?? 0) : undefined}
                onChange={(e) => set(f.name, e.target.value)}
            />
        );
    };

    // Pair consecutive `half` fields into one row
    const rows = [];
    for (let i = 0; i < fields.length; i++) {
        const f = fields[i];
        if (f.hidden) continue;
        const next = fields.slice(i + 1).find((x) => !x.hidden);
        if (f.half && next && next.half) {
            rows.push([f, next]);
            i = fields.indexOf(next);
        } else {
            rows.push([f]);
        }
    }

    return (
        <form onSubmit={submit}>
            {error && (
                <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '13px' }}>
                    {error}
                </div>
            )}
            {capture && <CaptureBar fields={fields} hint={capture.hint} onApply={applyCaptured} />}
            {rows.map((row) => (
                <div key={row[0].name} style={{ display: 'flex', gap: '12px' }}>
                    {row.map((f) => (
                        <div key={f.name} style={{ flex: 1, minWidth: 0 }}>
                            {renderField(f)}
                            {f.hint && <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '-10px', marginBottom: '12px' }}>{f.hint}</p>}
                        </div>
                    ))}
                </div>
            ))}
            <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                <Button type="submit" disabled={busy}>{busy ? busyLabel : submitLabel}</Button>
                {onCancel && <Button variant="outline" onClick={onCancel}>Cancel</Button>}
            </div>
        </form>
    );
};

export default FieldsForm;
