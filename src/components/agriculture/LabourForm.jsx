import React, { useState } from 'react';
import api from '../../utils/api';
import Button from '../shared/Button';
import Input from '../shared/Input';
import CaptureBar from '../shared/CaptureBar';
import { choices, asStrings } from '../../utils/captureApi';

const TASK_TYPES = ['planting', 'weeding', 'harvesting', 'spraying', 'irrigation', 'land_preparation', 'general', 'other'];
const PAYMENT_STATUSES = ['pending', 'paid', 'partial'];
const WAGE_TYPES = [
    { value: 'daily', label: 'Daily', unitLabel: 'Days Worked', unitPlaceholder: 'e.g. 1', rateLabel: 'Daily Wage (KSh)' },
    { value: 'weekly', label: 'Weekly', unitLabel: 'Weeks Worked', unitPlaceholder: 'e.g. 1', rateLabel: 'Weekly Wage (KSh)' },
    { value: 'monthly', label: 'Monthly', unitLabel: 'Months Worked', unitPlaceholder: 'e.g. 1', rateLabel: 'Monthly Wage (KSh)' },
];

// What the camera / voice helper can fill in on this form
const CAPTURE_FIELDS = [
    { name: 'worker_name', label: 'Worker Name', type: 'text' },
    { name: 'worker_phone', label: 'Worker Phone', type: 'tel' },
    { name: 'task_type', label: 'Task', type: 'select', options: choices(TASK_TYPES) },
    { name: 'description', label: 'Description', type: 'text' },
    { name: 'days_worked', label: 'Days Worked', type: 'number' },
    { name: 'daily_wage', label: 'Wage per day (KSh)', type: 'number' },
    { name: 'total_wage', label: 'Total Wage (KSh)', type: 'number' },
    { name: 'work_date', label: 'Work Date', type: 'date' },
    { name: 'payment_status', label: 'Payment Status', type: 'select', options: choices(PAYMENT_STATUSES) },
    { name: 'notes', label: 'Notes', type: 'text' }
];

const LabourForm = ({ seasonId, labour, onSuccess, onCancel }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        worker_name: labour?.worker_name || '',
        worker_phone: labour?.worker_phone || '',
        task_type: labour?.task_type || 'general',
        description: labour?.description || '',
        wage_type: labour?.wage_type || 'daily',
        days_worked: labour?.days_worked ?? '',
        daily_wage: labour?.daily_wage ?? '',
        total_wage: labour?.total_wage ?? '',
        work_date: labour?.work_date || new Date().toISOString().split('T')[0],
        payment_status: labour?.payment_status || 'pending',
        payment_date: labour?.payment_date || '',
        notes: labour?.notes || '',
    });

    const wageTypeConfig = WAGE_TYPES.find((w) => w.value === formData.wage_type) || WAGE_TYPES[0];

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => {
            const next = { ...prev, [name]: value };
            if (name === 'days_worked' || name === 'daily_wage') {
                const days = parseFloat(name === 'days_worked' ? value : prev.days_worked);
                const wage = parseFloat(name === 'daily_wage' ? value : prev.daily_wage);
                if (!isNaN(days) && !isNaN(wage)) {
                    next.total_wage = (days * wage).toString();
                }
            }
            return next;
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.worker_name || formData.days_worked === '' || formData.daily_wage === '') {
            setError('Worker name, days worked, and daily wage are required');
            return;
        }
        setLoading(true);
        setError('');
        try {
            const data = {
                ...formData,
                days_worked: parseFloat(formData.days_worked) || 0,
                daily_wage: parseFloat(formData.daily_wage) || 0,
                total_wage: parseFloat(formData.total_wage) || 0,
            };
            if (labour) {
                await api.put(`/agriculture/labour/${labour.id}`, data);
            } else {
                await api.post(`/agriculture/seasons/${seasonId}/labour`, data);
            }
            onSuccess();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to save labour record');
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit}>
            <CaptureBar fields={CAPTURE_FIELDS} hint="a note or list of farm workers, the work done and wages" onApply={(r) => setFormData((prev) => ({ ...prev, ...asStrings(r.values, [['days_worked', 'daily_wage', 'total_wage']]) }))} />
            {error && (
                <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
                    {error}
                </div>
            )}

            <Input label="Worker Name" name="worker_name" value={formData.worker_name} onChange={handleChange} placeholder="e.g. John Kamau" required />
            <Input label="Worker Phone" name="worker_phone" value={formData.worker_phone} onChange={handleChange} placeholder="07XX XXX XXX" />

            <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Task Type</label>
                <select name="task_type" value={formData.task_type} onChange={handleChange} className="input" style={{ appearance: 'auto' }}>
                    {TASK_TYPES.map((t) => (
                        <option key={t} value={t}>{t.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}</option>
                    ))}
                </select>
            </div>

            <Input label="Description" name="description" value={formData.description} onChange={handleChange} placeholder="What was done" />

            <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Wage Type</label>
                <select name="wage_type" value={formData.wage_type} onChange={handleChange} className="input" style={{ appearance: 'auto' }}>
                    {WAGE_TYPES.map((w) => (
                        <option key={w.value} value={w.value}>{w.label}</option>
                    ))}
                </select>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ flex: 1 }}>
                    <Input
                        label={wageTypeConfig.unitLabel}
                        name="days_worked"
                        type="number"
                        step="0.5"
                        value={formData.days_worked}
                        onChange={handleChange}
                        placeholder={wageTypeConfig.unitPlaceholder}
                        required
                    />
                </div>
                <div style={{ flex: 1 }}>
                    <Input label={wageTypeConfig.rateLabel} name="daily_wage" type="number" value={formData.daily_wage} onChange={handleChange} placeholder="0.00" required />
                </div>
            </div>
            <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '-10px', marginBottom: '16px' }}>
                Pick Daily, Weekly, or Monthly above, then enter how many {wageTypeConfig.unitLabel.toLowerCase()} and the {formData.wage_type} rate — the total below is calculated automatically.
            </p>

            <Input label="Total Wage (KSh)" name="total_wage" type="number" value={formData.total_wage} onChange={handleChange} placeholder="0.00" required />

            <Input label="Work Date" name="work_date" type="date" value={formData.work_date} onChange={handleChange} required />

            <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Payment Status</label>
                <select name="payment_status" value={formData.payment_status} onChange={handleChange} className="input" style={{ appearance: 'auto' }}>
                    {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                </select>
            </div>

            {formData.payment_status !== 'pending' && (
                <Input label="Payment Date" name="payment_date" type="date" value={formData.payment_date} onChange={handleChange} />
            )}

            <Input label="Notes" name="notes" value={formData.notes} onChange={handleChange} placeholder="Optional notes" />

            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                <Button type="submit" disabled={loading}>{loading ? 'Saving...' : (labour ? 'Update Record' : 'Add Labour Record')}</Button>
                <Button variant="outline" onClick={onCancel}>Cancel</Button>
            </div>
        </form>
    );
};

export default LabourForm;
