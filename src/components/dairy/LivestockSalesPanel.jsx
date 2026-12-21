import React, { useState, useEffect, useCallback } from 'react';
import { FaPlus, FaTrash } from 'react-icons/fa';
import api from '../../utils/api';
import { formatCurrency } from '../../utils/formatters';
import { LIVESTOCK_SALE_TYPES, PAYMENT_METHODS } from '../../utils/constants';
import Button from '../shared/Button';
import Modal from '../shared/Modal';
import FieldsForm from '../shared/FieldsForm';
import { localDateStr } from '../business/pos/bizApi';

const methodOptions = [{ value: '', label: 'Not recorded' }, ...PAYMENT_METHODS];

const Tab = ({ active, onClick, children }) => (
    <button className={`chip ${active ? 'active' : ''}`} onClick={onClick}>{children}</button>
);

const LivestockSalesPanel = ({ animals, onChanged }) => {
    const [tab, setTab] = useState('milk');
    const [milk, setMilk] = useState({ sales: [], summary: null });
    const [other, setOther] = useState({ sales: [], summary: null });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);

    const load = useCallback(async () => {
        try {
            const [m, o] = await Promise.all([api.get('/dairy/milk-sales'), api.get('/dairy/livestock-sales')]);
            setMilk(m.data);
            setOther(o.data);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load sales');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const remove = async (kind, id) => {
        if (!window.confirm('Delete this sale?')) return;
        try {
            await api.delete(kind === 'milk' ? `/dairy/milk-sales/${id}` : `/dairy/livestock-sales/${id}`);
            await load();
            onChanged && onChanged();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to delete');
        }
    };

    const animalOptions = [{ value: '', label: 'Not linked to one animal / flock' }, ...animals.filter((a) => a.status === 'active').map((a) => ({ value: a.id, label: `${a.name || a.tag_id} (${a.species}${a.is_flock ? `, ${a.quantity} birds` : ''})` }))];

    if (loading) return <div style={{ textAlign: 'center', padding: '24px' }}><div className="spinner" style={{ margin: '0 auto' }} /></div>;

    const rows = tab === 'milk' ? milk.sales : other.sales;
    const totalRevenue = tab === 'milk' ? milk.summary?.total_revenue : other.summary?.total_revenue;

    return (
        <div>
            {error && <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '12px', fontSize: '13px' }}>{error}</div>}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                <Tab active={tab === 'milk'} onClick={() => setTab('milk')}>Milk sales</Tab>
                <Tab active={tab === 'other'} onClick={() => setTab('other')}>Eggs, birds and other</Tab>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <div style={{ fontSize: '13px' }}>Total: <strong className="mono">{formatCurrency(totalRevenue || 0)}</strong></div>
                <Button onClick={() => setShowForm(true)} style={{ width: 'auto' }}><FaPlus /> Record sale</Button>
            </div>

            {rows.length === 0 ? <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>No sales recorded yet.</p> : rows.map((s) => (
                <div key={s.id} className="card" style={{ padding: '10px 12px' }}>
                    <div className="list-row">
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '13px', fontWeight: 600 }}>
                                {tab === 'milk'
                                    ? `${s.quantity_liters} L at ${formatCurrency(s.price_per_liter)}`
                                    : `${LIVESTOCK_SALE_TYPES[s.product_type] || s.product_type}: ${s.quantity} ${s.unit || ''} at ${formatCurrency(s.unit_price)}`}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                {[s.sale_date, s.buyer_name, tab === 'other' && (s.animal_name || s.tag_id), s.payment_method].filter(Boolean).join(' • ')}
                            </div>
                        </div>
                        <div className="mono" style={{ fontSize: '13px' }}>{formatCurrency(s.total_revenue)}</div>
                        <button className="chip" onClick={() => remove(tab, s.id)} aria-label="Delete"><FaTrash /></button>
                    </div>
                </div>
            ))}

            <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={tab === 'milk' ? 'Record milk sale' : 'Record sale'} size="small">
                {tab === 'milk' ? (
                    <FieldsForm
                        key="milk"
                        capture={{ hint: 'a milk sales receipt, delivery note or milk record book page' }}
                        fields={[
                            { name: 'sale_date', label: 'Date', type: 'date', required: true, default: localDateStr() },
                            { name: 'quantity_liters', label: 'Litres sold', type: 'number', required: true, half: true },
                            { name: 'price_per_liter', label: 'Price per litre (KSh)', type: 'number', required: true, half: true },
                            { name: 'buyer_name', label: 'Buyer', half: true },
                            { name: 'buyer_phone', label: 'Buyer phone', type: 'tel', half: true },
                            { name: 'payment_method', label: 'Payment', type: 'select', options: methodOptions },
                            { name: 'notes', label: 'Notes' }
                        ]}
                        submitLabel="Save sale"
                        onCancel={() => setShowForm(false)}
                        onSubmit={async (v) => {
                            await api.post('/dairy/milk-sales', v);
                            setShowForm(false); await load(); onChanged && onChanged();
                        }}
                    />
                ) : (
                    <FieldsForm
                        key="other"
                        capture={{ hint: 'a receipt or note for eggs, animals, birds, meat or manure sold' }}
                        fields={[
                            { name: 'product_type', label: 'What was sold', type: 'select', default: 'eggs', options: Object.entries(LIVESTOCK_SALE_TYPES).map(([value, label]) => ({ value, label })) },
                            { name: 'animal_id', label: 'From', type: 'select', options: animalOptions },
                            { name: 'sale_date', label: 'Date', type: 'date', required: true, default: localDateStr() },
                            { name: 'quantity', label: 'Quantity', type: 'number', required: true, half: true },
                            { name: 'unit', label: 'Unit', placeholder: 'eggs, trays, birds, kg', half: true },
                            { name: 'unit_price', label: 'Price per unit (KSh)', type: 'number', required: true },
                            { name: 'buyer_name', label: 'Buyer', half: true },
                            { name: 'payment_method', label: 'Payment', type: 'select', options: methodOptions, half: true },
                            { name: 'remove_from_stock', label: 'Take these birds (or this animal) off the stock list', type: 'checkbox' },
                            { name: 'notes', label: 'Notes' }
                        ]}
                        submitLabel="Save sale"
                        onCancel={() => setShowForm(false)}
                        onSubmit={async (v) => {
                            await api.post('/dairy/livestock-sales', { ...v, animal_id: v.animal_id ? Number(v.animal_id) : undefined });
                            setShowForm(false); await load(); onChanged && onChanged();
                        }}
                    />
                )}
            </Modal>
        </div>
    );
};

export default LivestockSalesPanel;
