import React, { useState } from 'react';
import api from '../../utils/api';
import Button from '../shared/Button';
import Input from '../shared/Input';
import CaptureBar from '../shared/CaptureBar';
import { choices, asStrings } from '../../utils/captureApi';

const FEED_CATEGORIES = ['hay', 'silage', 'concentrate', 'mineral', 'pasture', 'layers_mash', 'growers_mash', 'chick_mash', 'broiler_feed', 'grain', 'supplements', 'other'];

// What the camera / voice helper can fill in on this form
const CAPTURE_FIELDS = [
    { name: 'feed_type', label: 'Feed Type', type: 'text' },
    { name: 'category', label: 'Category', type: 'select', options: choices(FEED_CATEGORIES) },
    { name: 'description', label: 'Description', type: 'text' },
    { name: 'quantity', label: 'Quantity', type: 'number' },
    { name: 'unit', label: 'Unit (kg, bags, litres)', type: 'text' },
    { name: 'unit_cost', label: 'Unit Cost (KSh)', type: 'number' },
    { name: 'total_cost', label: 'Total Cost (KSh)', type: 'number' },
    { name: 'supplier', label: 'Supplier', type: 'text' },
    { name: 'purchase_date', label: 'Purchase Date', type: 'date' },
    { name: 'payment_method', label: 'Payment Method', type: 'text' }
];

const FeedCostForm = ({ animalId, cost, onSuccess, onCancel }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        feed_type: cost?.feed_type || '',
        category: cost?.category || 'concentrate',
        description: cost?.description || '',
        quantity: cost?.quantity ?? '',
        unit: cost?.unit || 'kg',
        unit_cost: cost?.unit_cost ?? '',
        total_cost: cost?.total_cost ?? '',
        supplier: cost?.supplier || '',
        purchase_date: cost?.purchase_date || new Date().toISOString().split('T')[0],
        payment_method: cost?.payment_method || '',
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
        if (!formData.feed_type || formData.total_cost === '') {
            setError('Feed type and total cost are required');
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
            if (cost) {
                await api.put(`/dairy/feed/${cost.id}`, data);
            } else {
                await api.post(`/dairy/animals/${animalId}/feed`, data);
            }
            onSuccess();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to save feed cost');
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit}>
            <CaptureBar fields={CAPTURE_FIELDS} hint="a receipt or invoice for animal feed" onApply={(r) => setFormData((prev) => ({ ...prev, ...asStrings(r.values, [['quantity', 'unit_cost', 'total_cost']]) }))} />
            {error && <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>{error}</div>}

            <Input label="Feed Type" name="feed_type" value={formData.feed_type} onChange={handleChange} placeholder="e.g. Dairy meal" required />

            <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Category</label>
                <select name="category" value={formData.category} onChange={handleChange} className="input" style={{ appearance: 'auto' }}>
                    {FEED_CATEGORIES.map((c) => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
                </select>
            </div>

            <Input label="Description" name="description" value={formData.description} onChange={handleChange} />

            <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ flex: 1 }}><Input label="Quantity" name="quantity" type="number" value={formData.quantity} onChange={handleChange} /></div>
                <div style={{ flex: 1 }}><Input label="Unit" name="unit" value={formData.unit} onChange={handleChange} placeholder="kg, bags, litres" /></div>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ flex: 1 }}><Input label="Unit Cost (KSh)" name="unit_cost" type="number" value={formData.unit_cost} onChange={handleChange} /></div>
                <div style={{ flex: 1 }}><Input label="Total Cost (KSh)" name="total_cost" type="number" value={formData.total_cost} onChange={handleChange} required /></div>
            </div>

            <Input label="Supplier" name="supplier" value={formData.supplier} onChange={handleChange} />
            <Input label="Purchase Date" name="purchase_date" type="date" value={formData.purchase_date} onChange={handleChange} required />
            <Input label="Payment Method" name="payment_method" value={formData.payment_method} onChange={handleChange} placeholder="M-Pesa, Cash..." />

            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                <Button type="submit" disabled={loading}>{loading ? 'Saving...' : (cost ? 'Update' : 'Add Feed Cost')}</Button>
                <Button variant="outline" onClick={onCancel}>Cancel</Button>
            </div>
        </form>
    );
};

export default FeedCostForm;
