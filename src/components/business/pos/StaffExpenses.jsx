import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { formatCurrency } from '../../../utils/formatters';
import BusinessTransactionForm from '../BusinessTransactionForm';
import { bizApi, errMsg } from './bizApi';
import { Loading, ErrorBanner, Empty, SectionTitle } from './ui';

/** Employee screen: record an expense, see the ones they recorded today. No income, no other people's entries. */
const StaffExpenses = ({ businessId }) => {
    const api = useMemo(() => bizApi(businessId), [businessId]);
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [saved, setSaved] = useState(false);
    const [formKey, setFormKey] = useState(0);

    const load = useCallback(async () => {
        try {
            const data = await api.get('/transactions');
            setItems(data.transactions || []);
        } catch (err) {
            setError(errMsg(err, 'Failed to load your expenses'));
        } finally {
            setLoading(false);
        }
    }, [api]);

    useEffect(() => { load(); }, [load]);

    if (loading) return <Loading label="Loading..." />;

    const total = items.reduce((s, t) => s + (Number(t.amount) || 0), 0);

    return (
        <div>
            <ErrorBanner message={error} onClose={() => setError('')} />
            <div className="card">
                <h3 style={{ fontSize: '14px', marginBottom: '12px' }}>Record an expense</h3>
                {saved && <div role="status" style={{ background: 'rgba(34,197,94,0.1)', color: 'var(--success)', padding: '10px', borderRadius: '8px', marginBottom: '12px', fontSize: '13px' }}>Expense recorded. The owner can see it now.</div>}
                <BusinessTransactionForm
                    key={formKey}
                    businessId={businessId}
                    mode="expense"
                    submitLabel="Save expense"
                    onSuccess={() => { setSaved(true); setFormKey((k) => k + 1); load(); }}
                />
            </div>

            <SectionTitle right={items.length > 0 && <span className="mono" style={{ fontSize: '12px' }}>{formatCurrency(total)}</span>}>My expenses today</SectionTitle>
            {items.length === 0 ? (
                <Empty icon="🧾" title="Nothing recorded yet today" hint="Expenses you save here show up for the owner straight away." />
            ) : items.map((t) => (
                <div key={t.id} className="card" style={{ padding: '10px 12px' }}>
                    <div className="list-row">
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '13px', fontWeight: 600 }}>{t.counterparty || t.category || 'Expense'}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{[t.category, t.description].filter(Boolean).join(' • ')}</div>
                        </div>
                        <div className="mono" style={{ fontSize: '13px', color: 'var(--danger)' }}>-{formatCurrency(t.amount)}</div>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default StaffExpenses;
