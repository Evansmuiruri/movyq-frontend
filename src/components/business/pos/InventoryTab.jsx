import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { FaPlus, FaEdit, FaTrash, FaExchangeAlt, FaSlidersH, FaHistory } from 'react-icons/fa';
import { formatCurrency } from '../../../utils/formatters';
import Button from '../../shared/Button';
import Modal from '../../shared/Modal';
import FieldsForm from '../../shared/FieldsForm';
import { bizApi, errMsg, formatDateTime } from './bizApi';
import { Loading, ErrorBanner, Empty, Stat, SearchBox, Chips, smallBtn } from './ui';

const UNITS = ['pcs', 'kg', 'g', 'litre', 'ml', 'pack', 'box', 'dozen', 'metre', 'bag'].map((u) => ({ value: u, label: u }));

const InventoryTab = ({ businessId, branchId, branches }) => {
    const api = useMemo(() => bizApi(businessId), [businessId]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('all');
    const [editing, setEditing] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [adjusting, setAdjusting] = useState(null);
    const [adjustMode, setAdjustMode] = useState('count');
    const [transferring, setTransferring] = useState(null);
    const [history, setHistory] = useState(null);

    const branch = branches.find((b) => b.id === branchId);
    const otherBranches = branches.filter((b) => b.id !== branchId && b.is_active);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const data = await api.get('/products', { branch_id: branchId });
            setProducts(data.products || []);
        } catch (err) {
            setError(errMsg(err, 'Failed to load inventory'));
        } finally {
            setLoading(false);
        }
    }, [api, branchId]);

    useEffect(() => { if (branchId) load(); }, [load, branchId]);

    const visible = useMemo(() => {
        const q = search.trim().toLowerCase();
        return products.filter((p) => {
            if (filter === 'low' && !p.low_stock) return false;
            if (!q) return true;
            return [p.name, p.sku, p.barcode, p.category].some((v) => v && String(v).toLowerCase().includes(q));
        });
    }, [products, search, filter]);

    const stockValue = products.reduce((s, p) => s + (p.track_stock ? Math.max(p.stock, 0) * (p.cost_price || 0) : 0), 0);
    const lowCount = products.filter((p) => p.low_stock).length;

    const remove = async (p) => {
        if (!window.confirm(`Delete ${p.name}?`)) return;
        try {
            const res = await api.del(`/products/${p.id}`);
            if (res.message) setError(res.message);
            load();
        } catch (err) {
            setError(errMsg(err, 'Could not delete product'));
        }
    };

    const openHistory = async (p) => {
        try {
            const data = await api.get('/stock/movements', { product_id: p.id, branch_id: branchId });
            setHistory({ product: p, movements: data.movements || [] });
        } catch (err) {
            setError(errMsg(err, 'Could not load stock history'));
        }
    };

    const productFields = [
        { name: 'name', label: 'Product name', required: true },
        { name: 'sku', label: 'SKU', half: true },
        { name: 'barcode', label: 'Barcode', half: true },
        { name: 'category', label: 'Category', half: true },
        { name: 'unit', label: 'Unit', type: 'select', options: UNITS, default: 'pcs', half: true },
        { name: 'cost_price', label: 'Cost price (KSh)', type: 'number', half: true },
        { name: 'selling_price', label: 'Selling price (KSh)', type: 'number', required: true, half: true },
        { name: 'reorder_level', label: 'Low-stock alert at', type: 'number', half: true },
        { name: 'opening_stock', label: `Opening stock${branch ? ` at ${branch.name}` : ''}`, type: 'number', half: true, hidden: !!editing },
        { name: 'track_stock', label: 'Track stock for this item (untick for services)', type: 'checkbox', defaultChecked: true }
    ];

    if (loading && products.length === 0) return <Loading label="Loading inventory..." />;

    return (
        <div>
            <ErrorBanner message={error} onClose={() => setError('')} />

            <div className="stat-grid">
                <Stat label="Products" value={products.length} />
                <Stat label={`Stock value (cost) at ${branch?.name || 'branch'}`} value={formatCurrency(stockValue)} />
                <Stat label="Low or out of stock" value={lowCount} tone={lowCount ? 'warning' : undefined} />
            </div>

            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                <Button onClick={() => { setEditing(null); setShowForm(true); }}><FaPlus /> Add product</Button>
            </div>

            <SearchBox value={search} onChange={setSearch} placeholder="Search products..." />
            <Chips value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'low', label: `Low stock (${lowCount})` }]} />

            {products.length === 0 ? (
                <Empty icon="📦" title="No products yet" hint="Add what you sell, with its cost and selling price.">
                    <Button onClick={() => { setEditing(null); setShowForm(true); }}><FaPlus /> Add product</Button>
                </Empty>
            ) : visible.length === 0 ? (
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Nothing matches.</p>
            ) : visible.map((p) => (
                <div key={p.id} className="card">
                    <div className="list-row" style={{ alignItems: 'flex-start' }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '14px', fontWeight: 600 }}>{p.name}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                {[p.sku && `SKU ${p.sku}`, p.category, `Sells ${formatCurrency(p.selling_price)}`, `Cost ${formatCurrency(p.cost_price)}`].filter(Boolean).join(' • ')}
                            </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            {p.track_stock ? (
                                <>
                                    <div className="mono" style={{ fontSize: '16px', fontWeight: 700, color: p.stock <= 0 ? 'var(--danger)' : p.low_stock ? 'var(--warning)' : 'var(--text-primary)' }}>{p.stock}</div>
                                    <div style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>{p.unit}</div>
                                </>
                            ) : <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>No stock</span>}
                        </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '10px' }}>
                        {!!p.track_stock && <Button variant="outline" size="small" style={smallBtn} onClick={() => { setAdjusting(p); setAdjustMode('count'); }}><FaSlidersH /> Adjust</Button>}
                        {!!p.track_stock && otherBranches.length > 0 && <Button variant="outline" size="small" style={smallBtn} onClick={() => setTransferring(p)}><FaExchangeAlt /> Transfer</Button>}
                        {!!p.track_stock && <Button variant="outline" size="small" style={smallBtn} onClick={() => openHistory(p)}><FaHistory /> History</Button>}
                        <Button variant="outline" size="small" style={smallBtn} onClick={() => { setEditing(p); setShowForm(true); }}><FaEdit /></Button>
                        <Button variant="danger" size="small" style={smallBtn} onClick={() => remove(p)}><FaTrash /></Button>
                    </div>
                </div>
            ))}

            <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editing ? 'Edit product' : 'Add product'}>
                <FieldsForm
                    key={editing ? editing.id : 'new'}
                    capture={{ hint: 'a product label, price list, stock sheet or supplier invoice line' }}
                    fields={productFields}
                    initial={editing ? { ...editing, track_stock: !!editing.track_stock } : {}}
                    submitLabel={editing ? 'Save changes' : 'Add product'}
                    onCancel={() => setShowForm(false)}
                    onSubmit={async (v) => {
                        if (editing) await api.put(`/products/${editing.id}`, v);
                        else await api.post('/products', { ...v, branch_id: branchId });
                        setShowForm(false);
                        load();
                    }}
                />
            </Modal>

            <Modal isOpen={!!adjusting} onClose={() => setAdjusting(null)} title={adjusting ? `Adjust stock: ${adjusting.name}` : ''} size="small">
                {adjusting && (
                    <>
                        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                            Currently {adjusting.stock} {adjusting.unit} at {branch?.name}.
                        </p>
                        <Chips value={adjustMode} onChange={setAdjustMode} options={[{ value: 'count', label: 'Stock take (set exact)' }, { value: 'change', label: 'Add or remove' }]} />
                        <FieldsForm
                            key={`${adjusting.id}-${adjustMode}`}
                            fields={[
                                adjustMode === 'count'
                                    ? { name: 'new_quantity', label: 'Counted quantity', type: 'number', required: true }
                                    : { name: 'quantity', label: 'Change (use a minus to remove)', type: 'number', required: true, min: -1000000 },
                                { name: 'note', label: 'Reason', placeholder: 'e.g. damaged, recount, found' }
                            ]}
                            submitLabel="Update stock"
                            onCancel={() => setAdjusting(null)}
                            onSubmit={async (v) => {
                                await api.post('/stock/adjust', { ...v, product_id: adjusting.id, branch_id: branchId });
                                setAdjusting(null);
                                load();
                            }}
                        />
                    </>
                )}
            </Modal>

            <Modal isOpen={!!transferring} onClose={() => setTransferring(null)} title={transferring ? `Transfer: ${transferring.name}` : ''} size="small">
                {transferring && (
                    <>
                        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                            {transferring.stock} {transferring.unit} available at {branch?.name}.
                        </p>
                        <FieldsForm
                            fields={[
                                { name: 'to_branch_id', label: 'Send to', type: 'select', required: true, options: otherBranches.map((b) => ({ value: b.id, label: b.name })), default: otherBranches[0]?.id },
                                { name: 'quantity', label: 'Quantity', type: 'number', required: true }
                            ]}
                            submitLabel="Transfer"
                            onCancel={() => setTransferring(null)}
                            onSubmit={async (v) => {
                                await api.post('/stock/transfer', { product_id: transferring.id, from_branch_id: branchId, to_branch_id: Number(v.to_branch_id), quantity: v.quantity });
                                setTransferring(null);
                                load();
                            }}
                        />
                    </>
                )}
            </Modal>

            <Modal isOpen={!!history} onClose={() => setHistory(null)} title={history ? `Stock history: ${history.product.name}` : ''} size="large">
                {history && (history.movements.length === 0 ? <p style={{ fontSize: '13px' }}>No movements yet.</p> : (
                    <div className="table-scroll">
                        <table>
                            <thead><tr><th>When</th><th>Type</th><th className="num">Qty</th><th>Note</th></tr></thead>
                            <tbody>
                                {history.movements.map((m) => (
                                    <tr key={m.id}>
                                        <td>{formatDateTime(m.created_at)}</td>
                                        <td>{m.type.replace('_', ' ')}</td>
                                        <td className="num" style={{ color: m.quantity < 0 ? 'var(--danger)' : 'var(--success)' }}>{m.quantity > 0 ? '+' : ''}{m.quantity}</td>
                                        <td>{m.note || ''}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ))}
            </Modal>
        </div>
    );
};

export default InventoryTab;
