import React, { useState } from 'react';
import api from '../../utils/api';
import Button from '../shared/Button';
import Input from '../shared/Input';
import CaptureBar from '../shared/CaptureBar';
import { choices, asStrings } from '../../utils/captureApi';

const AGRICULTURE_INPUT_TYPES = [
    'seed', 'fertilizer', 'pesticide', 'herbicide', 'labour',
    'machinery', 'transport', 'storage', 'irrigation', 'veterinary', 'other'
];

// What the camera / voice helper can fill in on this form
const CAPTURE_FIELDS = [
    { name: 'input_type', label: 'Input Type', type: 'select', options: choices(AGRICULTURE_INPUT_TYPES) },
    { name: 'description', label: 'Description', type: 'text' },
    { name: 'quantity', label: 'Quantity', type: 'number' },
    { name: 'unit', label: 'Unit (kg, bags, litres)', type: 'text' },
    { name: 'unit_cost', label: 'Unit Cost (KSh)', type: 'number' },
    { name: 'total_cost', label: 'Total Cost (KSh)', type: 'number' },
    { name: 'supplier', label: 'Supplier', type: 'text' },
    { name: 'purchase_date', label: 'Purchase Date', type: 'date' }
];

const InputForm = ({ seasonId, input, onSuccess, onCancel }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        input_type: input?.input_type || 'seed',
        description: input?.description || '',
        quantity: input?.quantity || '',
        unit: input?.unit || '',
        unit_cost: input?.unit_cost || '',
        total_cost: input?.total_cost || '',
        supplier: input?.supplier || '',
        purchase_date: input?.purchase_date || new Date().toISOString().split('T')[0]
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
        
        // Auto-calculate total cost
        if ((name === 'quantity' || name === 'unit_cost') && formData.quantity && formData.unit_cost) {
            const qty = name === 'quantity' ? parseFloat(value) : parseFloat(formData.quantity);
            const cost = name === 'unit_cost' ? parseFloat(value) : parseFloat(formData.unit_cost);
            if (!isNaN(qty) && !isNaN(cost)) {
                setFormData(prev => ({ ...prev, total_cost: (qty * cost).toString() }));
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
                unit_cost: parseFloat(formData.unit_cost) || 0,
                total_cost: parseFloat(formData.total_cost) || 0
            };

            if (input) {
                await api.put(`/agriculture/inputs/${input.id}`, data);
            } else {
                await api.post(`/agriculture/seasons/${seasonId}/inputs`, data);
            }
            onSuccess();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to save input');
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit}>
            <CaptureBar fields={CAPTURE_FIELDS} hint="a receipt or invoice for farm inputs such as seed, fertiliser or chemicals" onApply={(r) => setFormData((prev) => ({ ...prev, ...asStrings(r.values, [['quantity', 'unit_cost', 'total_cost']]) }))} />
            {error && (
                <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
                    {error}
                </div>
            )}

            <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Input Type</label>
                <select
                    name="input_type"
                    value={formData.input_type}
                    onChange={handleChange}
                    className="input"
                    style={{ appearance: 'auto' }}
                >
                    {AGRICULTURE_INPUT_TYPES.map((type) => (
                        <option key={type} value={type}>
                            {type.charAt(0).toUpperCase() + type.slice(1)}
                        </option>
                    ))}
                </select>
            </div>

            <Input label="Description" name="description" value={formData.description} onChange={handleChange} placeholder="Description" />

            <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ flex: 1 }}>
                    <Input label="Quantity" name="quantity" type="number" value={formData.quantity} onChange={handleChange} placeholder="0" />
                </div>
                <div style={{ flex: 1 }}>
                    <Input label="Unit" name="unit" value={formData.unit} onChange={handleChange} placeholder="kg, liters, bags" />
                </div>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ flex: 1 }}>
                    <Input label="Unit Cost (KSh)" name="unit_cost" type="number" value={formData.unit_cost} onChange={handleChange} placeholder="0.00" />
                </div>
                <div style={{ flex: 1 }}>
                    <Input label="Total Cost (KSh)" name="total_cost" type="number" value={formData.total_cost} onChange={handleChange} placeholder="0.00" required />
                </div>
            </div>

            <Input label="Supplier" name="supplier" value={formData.supplier} onChange={handleChange} placeholder="Supplier name" />
            <Input label="Purchase Date" name="purchase_date" type="date" value={formData.purchase_date} onChange={handleChange} required />

            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                <Button type="submit" disabled={loading}>{loading ? 'Saving...' : (input ? 'Update Input' : 'Add Input')}</Button>
                <Button variant="outline" onClick={onCancel}>Cancel</Button>
            </div>
        </form>
    );
};

export default InputForm;