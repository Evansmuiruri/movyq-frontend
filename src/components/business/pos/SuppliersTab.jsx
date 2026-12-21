import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { FaPlus, FaEdit, FaTrash, FaTruckLoading, FaHandHoldingUsd } from 'react-icons/fa';
import { formatCurrency } from '../../../utils/formatters';
import { PAYMENT_METHODS } from '../../../utils/constants';
import Button from '../../shared/Button';
import Modal from '../../shared/Modal';
import FieldsForm from '../../shared/FieldsForm';
import { bizApi, errMsg, formatDateTime } from './bizApi';
import { Loading, ErrorBanner, Empty, Stat, SectionTitle, smallBtn } from './ui';

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

// Receive stock from a supplier (or buy cash with no supplier). Raises stock at the current branch.
const PurchaseForm = ({ api, branchId, suppliers, products, supplierId, onDone, onCancel }) => {
    const [supplier, setSupplier] = useState(supplierId ? String(supplierId) : '');
    const [items, setItems] = useState([{ product_id: '', quantity: '', unit_cost: '' }]);
    const [paid, setPaid] = useState('');
    const [method, setMethod] = useState('cash');
    const [reference, setReference] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const total = round2(items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unit_cost) || 0), 0));
    const paidNow = paid === '' ? total : Math.min(Number(paid) || 0, total);

    const update = (idx, patch) => setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
    const pickProduct = (idx, id) => {
        const p = products.find((x) => String(x.id) === String(id));
        update(idx, { product_id: id, unit_cost: p ? p.cost_price : '' });
    };

    const submit = async () => {
        setError('');
        const lines = items.filter((i) => i.product_id && Number(i.quantity) > 0);
        if (lines.length === 0) return setError('Add at least one product with a quantity');
        if (paidNow < total && !supplier) return setError('Choose a supplier to buy on credit');
        setBusy(true);
        try {
            await api.post('/purchases', {
                supplier_id: supplier || undefined,
                branch_id: branchId,
                items: lines.map((i) => ({ product_id: Number(i.product_id), quantity: Number(i.quantity), unit_cost: Number(i.unit_cost) || 0 })),
                amount_paid: paidNow,
                method,
                reference: reference || undefined
            });
            onDone();
        } catch (err) {
            setError(errMsg(err, 'Could not record the purchase'));
            setBusy(false);
        }
    };

    return (
        <div>
            <ErrorBanner message={error} />
            <label style={{ fontSize: '13px', fontWeight: 500 }}>Supplier</label>
            <select className="input" style={{ appearance: 'auto', marginBottom: '12px' }} value={supplier} onChange={(e) => setSupplier(e.target.value)}>
                <option value="">No supplier (cash purchase)</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>

            {items.map((it, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '6px', marginBottom: '8px', alignItems: 'center' }}>
                    <select className="input" style={{ appearance: 'auto', flex: 2 }} value={it.product_id} onChange={(e) => pickProduct(idx, e.target.value)}>
                        <option value="">Product...</option>
                        {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                    <input className="input" type="number" min="0" step="any" placeholder="Qty" style={{ flex: 1, minWidth: 0 }} value={it.quantity} onChange={(e) => update(idx, { quantity: e.target.value })} />
                    <input className="input" type="number" min="0" step="any" placeholder="Unit cost" style={{ flex: 1, minWidth: 0 }} value={it.unit_cost} onChange={(e) => update(idx, { unit_cost: e.target.value })} />
                    {items.length > 1 && <button className="chip" onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))} aria-label="Remove line"><FaTrash /></button>}
                </div>
            ))}
            <Button variant="outline" size="small" onClick={() => setItems((p) => [...p, { product_id: '', quantity: '', unit_cost: '' }])} style={{ width: 'auto', marginBottom: '12px' }}><FaPlus /> Add line</Button>

            <div style={{ display: 'flex', gap: '8px' }}>
                <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Paid now (KSh)</label>
                    <input className="input" type="number" min="0" value={paid} placeholder={String(total)} onChange={(e) => setPaid(e.target.value)} />
                </div>
                <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Method</label>
                    <select className="input" style={{ appearance: 'auto' }} value={method} onChange={(e) => setMethod(e.target.value)}>
                        {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                </div>
            </div>
            <input className="input" style={{ marginTop: '8px' }} placeholder="Invoice / reference (optional)" value={reference} onChange={(e) => setReference(e.target.value)} />

            <div style={{ margin: '12px 0', fontSize: '14px' }}>
                Total <strong className="mono">{formatCurrency(total)}</strong>
                {total - paidNow > 0 && <span style={{ color: 'var(--warning)' }}> • on credit {formatCurrency(total - paidNow)}</span>}
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
                <Button onClick={submit} disabled={busy}>{busy ? 'Saving...' : 'Receive stock'}</Button>
                <Button variant="outline" onClick={onCancel}>Cancel</Button>
            </div>
        </div>
    );
};

const SuppliersTab = ({ businessId, branchId, branches }) => {
    const api = useMemo(() => bizApi(businessId), [businessId]);
    const [suppliers, setSuppliers] = useState([]);
    const [products, setProducts] = useState([]);
    const [purchases, setPurchases] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [editing, setEditing] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [receiving, setReceiving] = useState(null); // { supplierId }
    const [paying, setPaying] = useState(null);

    const branchName = branches.find((b) => b.id === branchId)?.name;

    const load = useCallback(async () => {
        try {
            const [s, p, pu] = await Promise.all([api.get('/suppliers'), api.get('/products'), api.get('/purchases')]);
            setSuppliers(s.suppliers || []);
            setProducts((p.products || []).filter((x) => x.track_stock));
            setPurchases(pu.purchases || []);
        } catch (err) {
            setError(errMsg(err, 'Failed to load suppliers'));
        } finally {
            setLoading(false);
        }
    }, [api]);

    useEffect(() => { load(); }, [load]);

    const owed = suppliers.reduce((s, x) => s + (x.balance || 0), 0);

    const remove = async (s) => {
        if (!window.confirm(`Delete ${s.name}?`)) return;
        try { await api.del(`/suppliers/${s.id}`); load(); } catch (err) { setError(errMsg(err, 'Could not delete supplier')); }
    };

    if (loading) return <Loading label="Loading suppliers..." />;

    return (
        <div>
            <ErrorBanner message={error} onClose={() => setError('')} />
            <div className="stat-grid">
                <Stat label="Suppliers" value={suppliers.length} />
                <Stat label="You owe suppliers" value={formatCurrency(owed)} tone={owed > 0 ? 'warning' : undefined} />
            </div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                <Button onClick={() => { setEditing(null); setShowForm(true); }}><FaPlus /> Add supplier</Button>
                <Button variant="outline" onClick={() => setReceiving({})} disabled={products.length === 0}><FaTruckLoading /> Receive stock</Button>
            </div>
            {products.length === 0 && <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '12px' }}>Add products in Inventory before receiving stock.</p>}

            {suppliers.length === 0 ? (
                <Empty icon="🚚" title="No suppliers yet" hint="Keep track of who you buy from and what you still owe them." />
            ) : suppliers.map((s) => (
                <div key={s.id} className="card">
                    <div className="list-row" style={{ alignItems: 'flex-start' }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '14px', fontWeight: 600 }}>{s.name}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                {[s.phone, `${s.purchase_count} order${s.purchase_count === 1 ? '' : 's'}`, `Bought ${formatCurrency(s.total_purchased)}`].filter(Boolean).join(' • ')}
                            </div>
                        </div>
                        {s.balance > 0.009 && (
                            <div style={{ textAlign: 'right' }}>
                                <div className="mono" style={{ color: 'var(--warning)', fontWeight: 700 }}>{formatCurrency(s.balance)}</div>
                                <div style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>you owe</div>
                            </div>
                        )}
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '10px' }}>
                        <Button size="small" style={smallBtn} onClick={() => setReceiving({ supplierId: s.id })} disabled={products.length === 0}><FaTruckLoading /> Receive stock</Button>
                        {s.balance > 0.009 && <Button variant="outline" size="small" style={smallBtn} onClick={() => setPaying(s)}><FaHandHoldingUsd /> Pay</Button>}
                        <Button variant="outline" size="small" style={smallBtn} onClick={() => { setEditing(s); setShowForm(true); }}><FaEdit /></Button>
                        <Button variant="danger" size="small" style={smallBtn} onClick={() => remove(s)}><FaTrash /></Button>
                    </div>
                </div>
            ))}

            {purchases.length > 0 && (
                <>
                    <SectionTitle>Recent stock received</SectionTitle>
                    {purchases.slice(0, 10).map((p) => (
                        <div key={p.id} className="card" style={{ padding: '10px 12px' }}>
                            <div className="list-row">
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontSize: '13px', fontWeight: 600 }}>{p.supplier_name || 'Cash purchase'}{p.reference ? ` • ${p.reference}` : ''}</div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                        {formatDateTime(p.created_at)} • {p.branch_name} • {p.items.map((i) => `${i.product_name} x${i.quantity}`).join(', ')}
                                    </div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <div className="mono" style={{ fontSize: '13px' }}>{formatCurrency(p.total)}</div>
                                    {p.total - p.amount_paid > 0.009 && <div style={{ fontSize: '10px', color: 'var(--warning)' }}>owing {formatCurrency(p.total - p.amount_paid)}</div>}
                                </div>
                            </div>
                        </div>
                    ))}
                </>
            )}

            <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editing ? 'Edit supplier' : 'Add supplier'}>
                <FieldsForm
                    key={editing ? editing.id : 'new'}
                    capture={{ hint: 'a supplier business card, invoice header or contact note' }}
                    fields={[
                        { name: 'name', label: 'Supplier name', required: true },
                        { name: 'phone', label: 'Phone', type: 'tel', half: true },
                        { name: 'email', label: 'Email', type: 'email', half: true },
                        { name: 'address', label: 'Address / location' },
                        { name: 'notes', label: 'Notes', type: 'textarea' }
                    ]}
                    initial={editing || {}}
                    submitLabel={editing ? 'Save changes' : 'Add supplier'}
                    onCancel={() => setShowForm(false)}
                    onSubmit={async (v) => {
                        if (editing) await api.put(`/suppliers/${editing.id}`, v); else await api.post('/suppliers', v);
                        setShowForm(false);
                        load();
                    }}
                />
            </Modal>

            <Modal isOpen={!!receiving} onClose={() => setReceiving(null)} title={`Receive stock at ${branchName || 'branch'}`} size="large">
                {receiving && (
                    <PurchaseForm api={api} branchId={branchId} suppliers={suppliers} products={products} supplierId={receiving.supplierId}
                        onCancel={() => setReceiving(null)} onDone={() => { setReceiving(null); load(); }} />
                )}
            </Modal>

            <Modal isOpen={!!paying} onClose={() => setPaying(null)} title={paying ? `Pay ${paying.name}` : ''} size="small">
                {paying && (
                    <>
                        <p style={{ fontSize: '13px', marginBottom: '12px' }}>You owe <strong>{formatCurrency(paying.balance)}</strong>. Payments clear the oldest orders first.</p>
                        <FieldsForm
                            fields={[
                                { name: 'amount', label: 'Amount (KSh)', type: 'number', required: true, default: paying.balance },
                                { name: 'method', label: 'Method', type: 'select', options: PAYMENT_METHODS, default: 'cash', half: true },
                                { name: 'reference', label: 'Reference', half: true }
                            ]}
                            submitLabel="Record payment"
                            onCancel={() => setPaying(null)}
                            onSubmit={async (v) => {
                                await api.post('/payments', { ...v, kind: 'supplier_payment', supplier_id: paying.id });
                                setPaying(null);
                                load();
                            }}
                        />
                    </>
                )}
            </Modal>
        </div>
    );
};

export default SuppliersTab;
