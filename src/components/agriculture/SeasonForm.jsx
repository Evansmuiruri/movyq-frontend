import React, { useState } from 'react';
import api from '../../utils/api';
import Button from '../shared/Button';
import Input from '../shared/Input';

const SeasonForm = ({ farmId, season, onSuccess, onCancel }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        name: season?.name || '',
        season_type: season?.season_type || 'planting',
        start_date: season?.start_date || new Date().toISOString().split('T')[0],
        end_date: season?.end_date || '',
        crop_type: season?.crop_type || '',
        expected_yield: season?.expected_yield || '',
        expected_yield_unit: season?.expected_yield_unit || 'kg',
        notes: season?.notes || ''
    });

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            if (season) {
                await api.put(`/agriculture/seasons/${season.id}`, formData);
            } else {
                await api.post(`/agriculture/farms/${farmId}/seasons`, formData);
            }
            onSuccess();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to save season');
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit}>
            {error && (
                <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
                    {error}
                </div>
            )}

            <Input label="Season Name" name="name" value={formData.name} onChange={handleChange} placeholder="e.g., 2026 Long Rains" required />

            <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Season Type</label>
                <select name="season_type" value={formData.season_type} onChange={handleChange} className="input" style={{ appearance: 'auto' }}>
                    <option value="planting">Planting</option>
                    <option value="harvesting">Harvesting</option>
                    <option value="dry">Dry Season</option>
                    <option value="wet">Wet Season</option>
                    <option value="other">Other</option>
                </select>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ flex: 1 }}>
                    <Input label="Start Date" name="start_date" type="date" value={formData.start_date} onChange={handleChange} required />
                </div>
                <div style={{ flex: 1 }}>
                    <Input label="End Date" name="end_date" type="date" value={formData.end_date} onChange={handleChange} />
                </div>
            </div>

            <Input label="Crop Type" name="crop_type" value={formData.crop_type} onChange={handleChange} placeholder="e.g., Maize, Beans" />

            <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ flex: 1 }}>
                    <Input label="Expected Yield" name="expected_yield" type="number" value={formData.expected_yield} onChange={handleChange} placeholder="0" />
                </div>
                <div style={{ flex: 1 }}>
                    <Input label="Unit" name="expected_yield_unit" value={formData.expected_yield_unit} onChange={handleChange} placeholder="kg" />
                </div>
            </div>

            <Input label="Notes" name="notes" value={formData.notes} onChange={handleChange} placeholder="Additional notes" />

            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                <Button type="submit" disabled={loading}>{loading ? 'Saving...' : (season ? 'Update Season' : 'Create Season')}</Button>
                <Button variant="outline" onClick={onCancel}>Cancel</Button>
            </div>
        </form>
    );
};

export default SeasonForm;