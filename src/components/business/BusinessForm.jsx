import React, { useState } from 'react';
import api from '../../utils/api';
import Button from '../shared/Button';
import Input from '../shared/Input';

const BusinessForm = ({ business, onSuccess, onCancel }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        name: business?.name || '',
        description: business?.description || '',
        type: business?.type || '',
        registration_number: business?.registration_number || '',
        location: business?.location || ''
    });

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            if (business) {
                await api.put(`/business/${business.id}`, formData);
            } else {
                await api.post('/business', formData);
            }
            onSuccess();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to save business');
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit}>
            {error && (
                <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '14px' }}>
                    {error}
                </div>
            )}

            <Input
                label="Business Name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter business name"
                required
            />

            <Input
                label="Description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Brief description"
            />

            <Input
                label="Business Type"
                name="type"
                value={formData.type}
                onChange={handleChange}
                placeholder="e.g., Retail, Wholesale, Service"
            />

            <Input
                label="Registration Number"
                name="registration_number"
                value={formData.registration_number}
                onChange={handleChange}
                placeholder="Business registration number"
            />

            <Input
                label="Location"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="Business location"
            />

            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                <Button type="submit" disabled={loading}>
                    {loading ? 'Saving...' : (business ? 'Update Business' : 'Create Business')}
                </Button>
                <Button variant="outline" onClick={onCancel}>
                    Cancel
                </Button>
            </div>
        </form>
    );
};

export default BusinessForm;