import React, { useState } from 'react';
import api from '../../utils/api';
import Button from '../shared/Button';
import Input from '../shared/Input';
import CaptureBar from '../shared/CaptureBar';
import { localDateStr } from './pos/bizApi';

// What the camera / voice helper can fill in. Employees (mode="expense") only ever record expenses.
const captureFields = (expenseOnly) => [
    ...(expenseOnly ? [] : [{ name: 'type', label: 'Type', type: 'select', options: [{ value: 'income', label: 'Income' }, { value: 'expense', label: 'Expense' }] }]),
    { name: 'amount', label: 'Amount (KSh)', type: 'number' },
    { name: 'counterparty', label: 'Counterparty (who was paid / who paid)', type: 'text' },
    { name: 'category', label: 'Category', type: 'text' },
    { name: 'description', label: 'Description', type: 'text' },
    { name: 'transaction_date', label: 'Date', type: 'date' }
];

const BusinessTransactionForm = ({ businessId, onSuccess, onCancel, mode = 'full', submitLabel = 'Add Transaction' }) => {
    const expenseOnly = mode === 'expense';
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        type: 'expense',
        amount: '',
        counterparty: '',
        category: '',
        description: '',
        transaction_date: localDateStr()
    });

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            await api.post(`/business/${businessId}/transactions`, {
                ...formData,
                type: expenseOnly ? 'expense' : formData.type,
                amount: parseFloat(formData.amount)
            });
            onSuccess();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to add transaction');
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

            <CaptureBar
                fields={captureFields(expenseOnly)}
                hint={expenseOnly ? 'a receipt or note for a business expense' : 'a receipt, invoice or M-Pesa message for a business income or expense'}
                onApply={(r) => setFormData((prev) => ({ ...prev, ...r.values, ...(expenseOnly ? { type: 'expense' } : {}) }))}
            />

            {!expenseOnly && (
                <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
                        <input type="radio" name="type" value="income" checked={formData.type === 'income'} onChange={handleChange} />
                        Income
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
                        <input type="radio" name="type" value="expense" checked={formData.type === 'expense'} onChange={handleChange} />
                        Expense
                    </label>
                </div>
            )}

            <Input
                label="Amount (KSh)"
                name="amount"
                type="number"
                value={formData.amount}
                onChange={handleChange}
                placeholder="0.00"
                required
            />

            <Input
                label="Counterparty"
                name="counterparty"
                value={formData.counterparty}
                onChange={handleChange}
                placeholder="Customer/Supplier name"
            />

            <Input
                label="Category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                placeholder="e.g., Sales, Inventory, Utilities"
            />

            <Input
                label="Description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Optional description"
            />

            <Input
                label="Date"
                name="transaction_date"
                type="date"
                value={formData.transaction_date}
                onChange={handleChange}
                required
            />

            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                <Button type="submit" disabled={loading}>
                    {loading ? 'Saving...' : submitLabel}
                </Button>
                {onCancel && <Button variant="outline" onClick={onCancel}>Cancel</Button>}
            </div>
        </form>
    );
};

export default BusinessTransactionForm;