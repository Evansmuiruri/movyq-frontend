import React, { useState } from 'react';
import api from '../../utils/api';
import Button from '../shared/Button';
import Input from '../shared/Input';

const FarmForm = ({ farm, onSuccess, onCancel }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        name: farm?.name || '',
        location: farm?.location || '',
        size: farm?.size || '',
        size_unit: farm?.size_unit || 'acres',
        crop_type: farm?.crop_type || '',
        soil_type: farm?.soil_type || '',
        notes: farm?.notes || ''
    });

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            if (farm) {
                await api.put(`/agriculture/farms/${farm.id}`, formData);
            } else {
                await api.post('/agriculture/farms', formData);
            }
            onSuccess();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to save farm');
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

            <Input label="Farm Name" name="name" value={formData.name} onChange={handleChange} placeholder="Enter farm name" required />
            <Input label="Location" name="location" value={formData.location} onChange={handleChange} placeholder="Farm location" />
            
            <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ flex: 1 }}>
                    <Input label="Size" name="size" type="number" value={formData.size} onChange={handleChange} placeholder="0" />
                </div>
                <div style={{ flex: 1 }}>
                    <Input label="Unit" name="size_unit" value={formData.size_unit} onChange={handleChange} placeholder="acres" />
                </div>
            </div>

            <Input label="Crop Type" name="crop_type" value={formData.crop_type} onChange={handleChange} placeholder="e.g., Maize, Beans, Wheat" />
            <Input label="Soil Type" name="soil_type" value={formData.soil_type} onChange={handleChange} placeholder="e.g., Loam, Sandy, Clay" />
            <Input label="Notes" name="notes" value={formData.notes} onChange={handleChange} placeholder="Additional notes" />

            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                <Button type="submit" disabled={loading}>{loading ? 'Saving...' : (farm ? 'Update Farm' : 'Create Farm')}</Button>
                <Button variant="outline" onClick={onCancel}>Cancel</Button>
            </div>
        </form>
    );
};

export default FarmForm;