import React, { useState } from 'react';
import api from '../../utils/api';
import Button from '../shared/Button';
import Input from '../shared/Input';
import CaptureBar from '../shared/CaptureBar';
import { asStrings } from '../../utils/captureApi';

// What the camera / voice helper can fill in on this form
const CAPTURE_FIELDS = [
    { name: 'product_name', label: 'Product Name', type: 'text' },
    { name: 'application_date', label: 'Application Date', type: 'date' },
    { name: 'quantity', label: 'Quantity', type: 'number' },
    { name: 'unit', label: 'Unit (ml, litres)', type: 'text' },
    { name: 'unit_cost', label: 'Unit Cost (KSh)', type: 'number' },
    { name: 'total_cost', label: 'Total Cost (KSh)', type: 'number' },
    { name: 'application_method', label: 'Application Method', type: 'text' },
    { name: 'notes', label: 'Notes', type: 'text' }
];

const AcaricideForm = ({ animalId, onSuccess, onCancel }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        application_date: new Date().toISOString().split('T')[0],
        product_name: '',
        quantity: '',
        unit: 'ml',
        unit_cost: '',
        total_cost: '',
        application_method: '',
        notes: '',
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => {
            const next = { ...prev, [name]: value };
            if (name === 'quantity' || name === 'unit_cost') {
                const qty = parseFloat(name === 'quantity' ? value : prev.quantity);
                const cost = parseFloat(name === 'unit_cost' ? value : prev.unit_cost);
                if (!isNaN(qty) && !isNaN(cost)) next.total_cost = (qty * cost).toString();
            }
            return next;
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.application_date || !formData.product_name || formData.total_cost === '') {
            setError('Application date, product name, and total cost are required');
            return;
        }
        setLoading(true);
        setError('');
        try {
            const data = {
                ...formData,
                quantity: parseFloat(formData.quantity) || 0,
                unit_cost: parseFloat(formData.unit_cost) || 0,
                total_cost: parseFloat(formData.total_cost) || 0,
            };
            await api.post(`/dairy/animals/${animalId}/acaricides`, data);
            onSuccess();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to save acaricide record');
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit}>
            <CaptureBar fields={CAPTURE_FIELDS} hint="a receipt or note for acaricide, dip or spray treatment" onApply={(r) => setFormData((prev) => ({ ...prev, ...asStrings(r.values, [['quantity', 'unit_cost', 'total_cost']]) }))} />
            {error && <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>{error}</div>}

            <Input label="Product Name" name="product_name" value={formData.product_name} onChange={handleChange} placeholder="e.g. Triatix, Norotraz" required />
            <Input label="Application Date" name="application_date" type="date" value={formData.application_date} onChange={handleChange} required />

            <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ flex: 1 }}><Input label="Quantity" name="quantity" type="number" value={formData.quantity} onChange={handleChange} /></div>
                <div style={{ flex: 1 }}><Input label="Unit" name="unit" value={formData.unit} onChange={handleChange} placeholder="ml, litres" /></div>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ flex: 1 }}><Input label="Unit Cost (KSh)" name="unit_cost" type="number" value={formData.unit_cost} onChange={handleChange} /></div>
                <div style={{ flex: 1 }}><Input label="Total Cost (KSh)" name="total_cost" type="number" value={formData.total_cost} onChange={handleChange} required /></div>
            </div>

            <Input label="Application Method" name="application_method" value={formData.application_method} onChange={handleChange} placeholder="Spray, dip, pour-on" />
            <Input label="Notes" name="notes" value={formData.notes} onChange={handleChange} />

            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                <Button type="submit" disabled={loading}>{loading ? 'Saving...' : 'Add Acaricide Record'}</Button>
                <Button variant="outline" onClick={onCancel}>Cancel</Button>
            </div>
        </form>
    );
};

export default AcaricideForm;
