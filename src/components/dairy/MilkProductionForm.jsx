import React, { useState } from 'react';
import api from '../../utils/api';
import Button from '../shared/Button';
import Input from '../shared/Input';
import CaptureBar from '../shared/CaptureBar';
import { asStrings } from '../../utils/captureApi';

// What the camera / voice helper can fill in on this form
const CAPTURE_FIELDS = [
    { name: 'date', label: 'Date', type: 'date' },
    { name: 'morning_yield', label: 'Morning Yield (L)', type: 'number' },
    { name: 'evening_yield', label: 'Evening Yield (L)', type: 'number' },
    { name: 'total_yield', label: 'Total Yield (L)', type: 'number' },
    { name: 'fat_content', label: 'Fat Content %', type: 'number' },
    { name: 'protein_content', label: 'Protein Content %', type: 'number' },
    { name: 'notes', label: 'Notes', type: 'text' }
];

const MilkProductionForm = ({ animalId, record, onSuccess, onCancel }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        date: record?.date || new Date().toISOString().split('T')[0],
        morning_yield: record?.morning_yield || '',
        evening_yield: record?.evening_yield || '',
        total_yield: record?.total_yield || '',
        fat_content: record?.fat_content || '',
        protein_content: record?.protein_content || '',
        notes: record?.notes || ''
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
        
        // Auto-calculate total
        if ((name === 'morning_yield' || name === 'evening_yield') && formData.morning_yield && formData.evening_yield) {
            const morning = name === 'morning_yield' ? parseFloat(value) : parseFloat(formData.morning_yield);
            const evening = name === 'evening_yield' ? parseFloat(value) : parseFloat(formData.evening_yield);
            if (!isNaN(morning) && !isNaN(evening)) {
                setFormData(prev => ({ ...prev, total_yield: (morning + evening).toString() }));
            }
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const data = {
                ...formData,
                morning_yield: parseFloat(formData.morning_yield) || 0,
                evening_yield: parseFloat(formData.evening_yield) || 0,
                total_yield: parseFloat(formData.total_yield) || 0,
                fat_content: parseFloat(formData.fat_content) || 0,
                protein_content: parseFloat(formData.protein_content) || 0
            };

            if (record) {
                await api.put(`/dairy/milk/${record.id}`, data);
            } else {
                await api.post(`/dairy/animals/${animalId}/milk`, data);
            }
            onSuccess();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to save milk record');
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit}>
            <CaptureBar fields={CAPTURE_FIELDS} hint="a page from a milk record book" onApply={(r) => setFormData((prev) => ({ ...prev, ...asStrings(r.values, []) }))} />
            {error && (
                <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
                    {error}
                </div>
            )}

            <Input label="Date" name="date" type="date" value={formData.date} onChange={handleChange} required />

            <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ flex: 1 }}>
                    <Input label="Morning Yield (L)" name="morning_yield" type="number" value={formData.morning_yield} onChange={handleChange} placeholder="0" />
                </div>
                <div style={{ flex: 1 }}>
                    <Input label="Evening Yield (L)" name="evening_yield" type="number" value={formData.evening_yield} onChange={handleChange} placeholder="0" />
                </div>
            </div>

            <Input label="Total Yield (L)" name="total_yield" type="number" value={formData.total_yield} onChange={handleChange} placeholder="0" required />

            <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ flex: 1 }}>
                    <Input label="Fat Content %" name="fat_content" type="number" value={formData.fat_content} onChange={handleChange} placeholder="0" step="0.1" />
                </div>
                <div style={{ flex: 1 }}>
                    <Input label="Protein Content %" name="protein_content" type="number" value={formData.protein_content} onChange={handleChange} placeholder="0" step="0.1" />
                </div>
            </div>

            <Input label="Notes" name="notes" value={formData.notes} onChange={handleChange} placeholder="Additional notes" />

            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                <Button type="submit" disabled={loading}>{loading ? 'Saving...' : (record ? 'Update Record' : 'Add Record')}</Button>
                <Button variant="outline" onClick={onCancel}>Cancel</Button>
            </div>
        </form>
    );
};

export default MilkProductionForm;