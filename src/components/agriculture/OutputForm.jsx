import React, { useState } from 'react';
import api from '../../utils/api';
import Button from '../shared/Button';
import Input from '../shared/Input';
import CaptureBar from '../shared/CaptureBar';
import { choices, asStrings } from '../../utils/captureApi';

const OUTPUT_TYPES = ['harvest', 'sale', 'byproduct'];

// What the camera / voice helper can fill in on this form
const CAPTURE_FIELDS = [
    { name: 'output_type', label: 'Type', type: 'select', options: choices(OUTPUT_TYPES) },
    { name: 'description', label: 'Description', type: 'text' },
    { name: 'quantity', label: 'Quantity', type: 'number' },
    { name: 'unit', label: 'Unit (kg, bags)', type: 'text' },
    { name: 'unit_price', label: 'Unit Price (KSh)', type: 'number' },
    { name: 'total_value', label: 'Total Value (KSh)', type: 'number' },
    { name: 'buyer', label: 'Buyer', type: 'text' },
    { name: 'sale_date', label: 'Sale Date', type: 'date' }
];

const OutputForm = ({ seasonId, output, onSuccess, onCancel }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        output_type: output?.output_type || 'harvest',
        description: output?.description || '',
        quantity: output?.quantity || '',
        unit: output?.unit || 'kg',
        unit_price: output?.unit_price || '',
        total_value: output?.total_value || '',
        buyer: output?.buyer || '',
        sale_date: output?.sale_date || new Date().toISOString().split('T')[0]
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
        
        // Auto-calculate total value
        if ((name === 'quantity' || name === 'unit_price') && formData.quantity && formData.unit_price) {
            const qty = name === 'quantity' ? parseFloat(value) : parseFloat(formData.quantity);
            const price = name === 'unit_price' ? parseFloat(value) : parseFloat(formData.unit_price);
            if (!isNaN(qty) && !isNaN(price)) {
                setFormData(prev => ({ ...prev, total_value: (qty * price).toString() }));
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
                quantity: parseFloat(formData.quantity) || 0,
                unit_price: parseFloat(formData.unit_price) || 0,
                total_value: parseFloat(formData.total_value) || 0
            };

            if (output) {
                await api.put(`/agriculture/outputs/${output.id}`, data);
            } else {
                await api.post(`/agriculture/seasons/${seasonId}/outputs`, data);
            }
            onSuccess();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to save output');
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit}>
            <CaptureBar fields={CAPTURE_FIELDS} hint="a harvest note or a receipt for crops sold" onApply={(r) => setFormData((prev) => ({ ...prev, ...asStrings(r.values, [['quantity', 'unit_price', 'total_value']]) }))} />
            {error && (
                <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
                    {error}
                </div>
            )}

            <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Output Type</label>
                <select name="output_type" value={formData.output_type} onChange={handleChange} className="input" style={{ appearance: 'auto' }}>
                    {OUTPUT_TYPES.map((type) => (
                        <option key={type} value={type}>
                            {type.charAt(0).toUpperCase() + type.slice(1)}
                        </option>
                    ))}
                </select>
            </div>

            <Input label="Description" name="description" value={formData.description} onChange={handleChange} placeholder="Description" />

            <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ flex: 1 }}>
                    <Input label="Quantity" name="quantity" type="number" value={formData.quantity} onChange={handleChange} placeholder="0" required />
                </div>
                <div style={{ flex: 1 }}>
                    <Input label="Unit" name="unit" value={formData.unit} onChange={handleChange} placeholder="kg, bags" />
                </div>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ flex: 1 }}>
                    <Input label="Unit Price (KSh)" name="unit_price" type="number" value={formData.unit_price} onChange={handleChange} placeholder="0.00" />
                </div>
                <div style={{ flex: 1 }}>
                    <Input label="Total Value (KSh)" name="total_value" type="number" value={formData.total_value} onChange={handleChange} placeholder="0.00" required />
                </div>
            </div>

            <Input label="Buyer" name="buyer" value={formData.buyer} onChange={handleChange} placeholder="Buyer name" />
            <Input label="Sale Date" name="sale_date" type="date" value={formData.sale_date} onChange={handleChange} required />

            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                <Button type="submit" disabled={loading}>{loading ? 'Saving...' : (output ? 'Update Output' : 'Add Output')}</Button>
                <Button variant="outline" onClick={onCancel}>Cancel</Button>
            </div>
        </form>
    );
};

export default OutputForm;