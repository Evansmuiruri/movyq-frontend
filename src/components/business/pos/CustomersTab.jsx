import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { FaPlus, FaEdit, FaTrash, FaHandHoldingUsd, FaHistory } from 'react-icons/fa';
import { formatCurrency } from '../../../utils/formatters';
import { PAYMENT_METHODS } from '../../../utils/constants';
import Button from '../../shared/Button';
import Modal from '../../shared/Modal';
import FieldsForm from '../../shared/FieldsForm';
import { bizApi, errMsg, formatDateTime } from './bizApi';
import { Loading, ErrorBanner, Empty, Stat, SearchBox, smallBtn, methodLabel } from './ui';

const CustomersTab = ({ businessId }) => {
    const api = useMemo(() => bizApi(businessId), [businessId]);
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [editing, setEditing] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [paying, setPaying] = useState(null);
    const [detail, setDetail] = useState(null);

    const load = useCallback(async () => {
        try {
            const data = await api.get('/customers');
            setCustomers(data.customers || []);
        } catch (err) {
            setError(errMsg(err, 'Failed to load customers'));
        } finally {
            setLoading(false);
        }
    }, [api]);

    useEffect(() => { load(); }, [load]);

    const shown = customers.filter((c) => {
        const q = search.trim().toLowerCase();
        return !q || c.name.toLowerCase().includes(q) || (c.phone || '').includes(q);
    });
    const owed = customers.reduce((s, c) => s + (c.balance || 0), 0);

    const remove = async (c) => {
        if (!window.confirm(`Delete ${c.name}?`)) return;
        try { await api.del(`/customers/${c.id}`); load(); } catch (err) { setError(errMsg(err, 'Could not delete customer')); }
    };

    const openDetail = async (c) => {
        try {
            const data = await api.get(`/customers/${c.id}`);
            setDetail(data);
        } catch (err) {
            setError(errMsg(err, 'Could not load customer history'));
        }
    };

    if (loading) return <Loading label="Loading customers..." />;

    return (
        <div>
            <ErrorBanner message={error} onClose={() => setError('')} />
            <div className="stat-grid">
                <Stat label="Customers" value={customers.length} />
                <Stat label="Owed to you" value={formatCurrency(owed)} tone={owed > 0 ? 'warning' : undefined} />
            </div>
            <Button onClick={() => { setEditing(null); setShowForm(true); }} style={{ marginBottom: '12px' }}><FaPlus /> Add customer</Button>
            <SearchBox value={search} onChange={setSearch} placeholder="Search by name or phone..." />

            {customers.length === 0 ? (
                <Empty icon="🧑‍🤝‍🧑" title="No customers yet" hint="Save regular customers to sell on credit and track what they owe." />
            ) : shown.map((c) => (
                <div key={c.id} className="card">
                    <div className="list-row" style={{ alignItems: 'flex-start' }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '14px', fontWeight: 600 }}>{c.name}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                {[c.phone, `${c.sales_count} sale${c.sales_count === 1 ? '' : 's'}`, `Spent ${formatCurrency(c.total_spent)}`, c.credit_limit > 0 && `Limit ${formatCurrency(c.credit_limit)}`].filter(Boolean).join(' • ')}
                            </div>
                        </div>
                        {c.balance > 0.009 && (
                            <div style={{ textAlign: 'right' }}>
                                <div className="mono" style={{ color: 'var(--danger)', fontWeight: 700 }}>{formatCurrency(c.balance)}</div>
                                <div style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>owes</div>
                            </div>
                        )}
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '10px' }}>
                        {c.balance > 0.009 && <Button size="small" style={smallBtn} onClick={() => setPaying(c)}><FaHandHoldingUsd /> Receive payment</Button>}
                        <Button variant="outline" size="small" style={smallBtn} onClick={() => openDetail(c)}><FaHistory /> History</Button>
                        <Button variant="outline" size="small" style={smallBtn} onClick={() => { setEditing(c); setShowForm(true); }}><FaEdit /></Button>
                        <Button variant="danger" size="small" style={smallBtn} onClick={() => remove(c)}><FaTrash /></Button>
                    </div>
                </div>
            ))}

            <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editing ? 'Edit customer' : 'Add customer'}>
                <FieldsForm
                    key={editing ? editing.id : 'new'}
                    capture={{ hint: 'a customer business card or contact note' }}
                    fields={[
                        { name: 'name', label: 'Name', required: true },
                        { name: 'phone', label: 'Phone', type: 'tel', half: true },
                        { name: 'email', label: 'Email', type: 'email', half: true },
                        { name: 'address', label: 'Address / location' },
                        { name: 'credit_limit', label: 'Credit limit (KSh, 0 = no limit)', type: 'number' },
                        { name: 'notes', label: 'Notes', type: 'textarea' }
                    ]}
                    initial={editing || {}}
                    submitLabel={editing ? 'Save changes' : 'Add customer'}
                    onCancel={() => setShowForm(false)}
                    onSubmit={async (v) => {
                        if (editing) await api.put(`/customers/${editing.id}`, v); else await api.post('/customers', v);
                        setShowForm(false);
                        load();
                    }}
                />
            </Modal>

            <Modal isOpen={!!paying} onClose={() => setPaying(null)} title={paying ? `Payment from ${paying.name}` : ''} size="small">
                {paying && (
                    <>
                        <p style={{ fontSize: '13px', marginBottom: '12px' }}>Balance owed: <strong>{formatCurrency(paying.balance)}</strong>. Payments clear the oldest sales first.</p>
                        <FieldsForm
                            fields={[
                                { name: 'amount', label: 'Amount (KSh)', type: 'number', required: true, default: paying.balance },
                                { name: 'method', label: 'Method', type: 'select', options: PAYMENT_METHODS, default: 'cash', half: true },
                                { name: 'reference', label: 'Reference / M-Pesa code', half: true }
                            ]}
                            submitLabel="Record payment"
                            onCancel={() => setPaying(null)}
                            onSubmit={async (v) => {
                                await api.post('/payments', { ...v, kind: 'customer_payment', customer_id: paying.id });
                                setPaying(null);
                                load();
                            }}
                        />
                    </>
                )}
            </Modal>

            <Modal isOpen={!!detail} onClose={() => setDetail(null)} title={detail ? detail.customer.name : ''} size="large">
                {detail && (
                    <div>
                        <p style={{ fontSize: '13px', marginBottom: '12px' }}>
                            Spent {formatCurrency(detail.customer.total_spent)} across {detail.customer.sales_count} sales. Owes {formatCurrency(detail.customer.balance)}.
                        </p>
                        <h4 style={{ fontSize: '13px', margin: '8px 0' }}>Recent sales</h4>
                        <div className="table-scroll">
                            <table>
                                <thead><tr><th>Receipt</th><th>When</th><th className="num">Total</th><th className="num">Paid</th></tr></thead>
                                <tbody>
                                    {detail.sales.map((s) => (
                                        <tr key={s.id}><td>{s.receipt_no}</td><td>{formatDateTime(s.created_at)}</td><td className="num">{formatCurrency(s.total)}</td><td className="num">{formatCurrency(s.amount_paid)}</td></tr>
                                    ))}
                                    {detail.sales.length === 0 && <tr><td colSpan="4">No sales yet.</td></tr>}
                                </tbody>
                            </table>
                        </div>
                        {detail.payments.length > 0 && (
                            <>
                                <h4 style={{ fontSize: '13px', margin: '16px 0 8px' }}>Debt payments</h4>
                                <div className="table-scroll">
                                    <table>
                                        <thead><tr><th>When</th><th>Method</th><th className="num">Amount</th></tr></thead>
                                        <tbody>
                                            {detail.payments.map((p) => (
                                                <tr key={p.id}><td>{formatDateTime(p.created_at)}</td><td>{methodLabel(p.method)}</td><td className="num">{formatCurrency(p.amount)}</td></tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )}
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default CustomersTab;
