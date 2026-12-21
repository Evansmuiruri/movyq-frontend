import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { FaPlus, FaMinus, FaTrash, FaUserPlus } from 'react-icons/fa';
import { formatCurrency } from '../../../utils/formatters';
import { PAYMENT_METHODS } from '../../../utils/constants';
import Button from '../../shared/Button';
import Modal from '../../shared/Modal';
import FieldsForm from '../../shared/FieldsForm';
import CaptureBar from '../../shared/CaptureBar';
import { matchProducts } from '../../../utils/matchProducts';
import { bizApi, errMsg, formatDateTime } from './bizApi';
import { Loading, ErrorBanner, Empty, SearchBox, SectionTitle, methodLabel } from './ui';
import Receipt from './Receipt';

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

const SellTab = ({ businessId, business, branchId, staff = false, canDiscount = false }) => {
    const api = useMemo(() => bizApi(businessId), [businessId]);
    // Employees sell at listed prices unless the owner has allowed otherwise (the server enforces this as well)
    const flexible = !staff || canDiscount;
    const [products, setProducts] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [recent, setRecent] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');

    const [cart, setCart] = useState([]);
    const [discount, setDiscount] = useState('');
    const [taxPercent, setTaxPercent] = useState('');
    const [customerId, setCustomerId] = useState('');
    const [employeeId, setEmployeeId] = useState('');
    const [method, setMethod] = useState('cash');
    const [tendered, setTendered] = useState('');
    const [reference, setReference] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const [receipt, setReceipt] = useState(null);
    const [showCustom, setShowCustom] = useState(false);
    const [showNewCustomer, setShowNewCustomer] = useState(false);
    const [scanNote, setScanNote] = useState('');

    const loadProducts = useCallback(async () => {
        const data = await api.get('/products', { branch_id: branchId });
        setProducts(data.products || []);
    }, [api, branchId]);

    const loadRecent = useCallback(async () => {
        const data = await api.get('/sales', { branch_id: branchId, limit: 15 });
        setRecent(data.sales || []);
    }, [api, branchId]);

    useEffect(() => {
        if (!branchId) return;
        let alive = true;
        setLoading(true);
        setCart([]);
        Promise.all([loadProducts(), loadRecent(), api.get('/customers'), staff ? Promise.resolve({ employees: [] }) : api.get('/employees')])
            .then(([, , c, e]) => {
                if (!alive) return;
                setCustomers(c.customers || []);
                setEmployees(e.employees || []);
            })
            .catch((err) => alive && setError(errMsg(err, 'Failed to load the till')))
            .finally(() => alive && setLoading(false));
        return () => { alive = false; };
    }, [api, branchId, loadProducts, loadRecent, staff]);

    // ---------- cart ----------
    const addProduct = (p) => {
        setError('');
        setCart((prev) => {
            const existing = prev.find((l) => l.product_id === p.id);
            const nextQty = (existing ? existing.quantity : 0) + 1;
            if (p.track_stock && nextQty > p.stock) {
                setError(`Only ${p.stock} ${p.name} in stock at this branch`);
                return prev;
            }
            if (existing) return prev.map((l) => (l.product_id === p.id ? { ...l, quantity: nextQty } : l));
            return [...prev, { key: `p${p.id}`, product_id: p.id, name: p.name, unit_price: p.selling_price, quantity: 1, track_stock: !!p.track_stock, stock: p.stock }];
        });
    };

    const setQty = (key, qty) => {
        setCart((prev) => prev.map((l) => {
            if (l.key !== key) return l;
            let q = Number(qty);
            if (isNaN(q) || q < 0) q = 0;
            if (l.track_stock && q > l.stock) {
                setError(`Only ${l.stock} ${l.name} in stock at this branch`);
                q = l.stock;
            }
            return { ...l, quantity: q };
        }));
    };

    const setPrice = (key, price) => setCart((prev) => prev.map((l) => (l.key === key ? { ...l, unit_price: price === '' ? '' : Number(price) } : l)));
    const removeLine = (key) => setCart((prev) => prev.filter((l) => l.key !== key));

    // Items read from a photo of a list or heard by voice: match them to products and add them to the cart
    const addScanned = (result) => {
        const { matched, unmatched } = matchProducts(result.items, products);
        const notes = [];
        let next = [...cart];
        matched.forEach(({ product: p, quantity, unit_price }) => {
            if (p.track_stock && p.stock <= 0) { notes.push(`${p.name} is out of stock`); return; }
            const existing = next.find((l) => l.product_id === p.id);
            const wanted = (existing ? existing.quantity : 0) + quantity;
            const qty = p.track_stock ? Math.min(wanted, p.stock) : wanted;
            if (qty < wanted) notes.push(`Only ${p.stock} ${p.name} in stock`);
            const price = flexible && unit_price !== null && unit_price !== undefined ? unit_price : p.selling_price;
            if (existing) next = next.map((l) => (l.product_id === p.id ? { ...l, quantity: qty } : l));
            else next.push({ key: `p${p.id}`, product_id: p.id, name: p.name, unit_price: price, quantity: qty, track_stock: !!p.track_stock, stock: p.stock });
        });
        const stillMissing = [];
        unmatched.forEach((u) => {
            if (flexible && u.unit_price !== null && u.unit_price !== undefined) {
                next.push({ key: `c${Date.now()}${next.length}`, product_id: null, name: u.name, unit_price: u.unit_price, quantity: u.quantity, track_stock: false, stock: 0 });
            } else stillMissing.push(`${u.name} (${u.quantity})`);
        });
        setCart(next);
        if (stillMissing.length) notes.push(`Not found in inventory: ${stillMissing.join(', ')}`);
        setScanNote(notes.join('. '));
    };

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return products;
        return products.filter((p) => [p.name, p.sku, p.barcode, p.category].some((v) => v && String(v).toLowerCase().includes(q)));
    }, [products, search]);

    const onSearchEnter = (e) => {
        if (e.key !== 'Enter') return;
        const q = search.trim().toLowerCase();
        const exact = products.find((p) => (p.barcode && p.barcode.toLowerCase() === q) || (p.sku && p.sku.toLowerCase() === q));
        const pick = exact || (filtered.length === 1 ? filtered[0] : null);
        if (pick && (!pick.track_stock || pick.stock > 0)) {
            addProduct(pick);
            setSearch('');
        }
    };

    // ---------- totals ----------
    const subtotal = round2(cart.reduce((s, l) => s + (Number(l.quantity) || 0) * (Number(l.unit_price) || 0), 0));
    const discountValue = Math.min(round2(Number(discount) || 0), subtotal);
    const tax = round2((subtotal - discountValue) * ((Number(taxPercent) || 0) / 100));
    const total = round2(subtotal - discountValue + tax);
    const isCredit = method === 'credit';
    const received = isCredit ? 0 : (tendered === '' ? total : Number(tendered) || 0);
    const paid = Math.min(received, total);
    const change = isCredit ? 0 : round2(Math.max(0, received - total));
    const balance = round2(total - paid);
    const selectedCustomer = customers.find((c) => String(c.id) === String(customerId));

    const resetSale = () => {
        setCart([]); setDiscount(''); setTaxPercent(''); setTendered(''); setReference('');
        setCustomerId(''); setMethod('cash');
    };

    const checkout = async () => {
        setError('');
        const lines = cart.filter((l) => Number(l.quantity) > 0);
        if (lines.length === 0) return setError('Add at least one item to the cart');
        if (lines.some((l) => l.unit_price === '' || Number(l.unit_price) < 0)) return setError('Every item needs a valid price');
        if (balance > 0 && !customerId) return setError('Choose a customer to sell on credit or part payment');

        setSubmitting(true);
        try {
            const data = await api.post('/sales', {
                branch_id: branchId,
                customer_id: customerId || undefined,
                employee_id: employeeId || undefined,
                items: lines.map((l) => (l.product_id
                    ? { product_id: l.product_id, quantity: Number(l.quantity), unit_price: Number(l.unit_price) }
                    : { name: l.name, quantity: Number(l.quantity), unit_price: Number(l.unit_price) })),
                discount: discountValue,
                tax_percent: Number(taxPercent) || 0,
                payment_method: method,
                amount_paid: isCredit ? 0 : (tendered === '' ? undefined : Number(tendered)),
                payment_reference: reference || undefined
            });
            setReceipt(data.sale);
            resetSale();
            await Promise.all([loadProducts(), loadRecent()]);
            if (customerId) api.get('/customers').then((c) => setCustomers(c.customers || [])).catch(() => {});
        } catch (err) {
            setError(errMsg(err, 'Could not complete the sale'));
        } finally {
            setSubmitting(false);
        }
    };

    const openReceipt = async (id) => {
        try {
            const data = await api.get(`/sales/${id}`);
            setReceipt(data.sale);
        } catch (err) {
            setError(errMsg(err, 'Could not open the receipt'));
        }
    };

    const voidSale = async (sale) => {
        if (!window.confirm(`Void ${sale.receipt_no}? Stock will be returned and any money taken will be refunded.`)) return;
        try {
            const data = await api.post(`/sales/${sale.id}/void`, { reason: 'Voided from till' });
            setReceipt(data.sale);
            await Promise.all([loadProducts(), loadRecent()]);
        } catch (err) {
            setError(errMsg(err, 'Could not void this sale'));
        }
    };

    if (loading) return <Loading label="Opening the till..." />;

    return (
        <div>
            <ErrorBanner message={error} onClose={() => setError('')} />

            <div className="pos-grid">
                {/* ---------- products ---------- */}
                <div>
                    <SearchBox value={search} onChange={setSearch} placeholder="Search or scan barcode / SKU, then press Enter" onKeyDown={onSearchEnter} />
                    <CaptureBar kind="sale_items" title="Add items from a photo of a list, or by voice" hint="the items a customer wants to buy, with quantities" onApply={addScanned} />
                    {scanNote && <div role="status" style={{ fontSize: '12px', color: 'var(--warning)', margin: '-8px 0 12px' }}>{scanNote}</div>}
                    {products.length === 0 ? (
                        <Empty icon="📦" title="No products yet" hint="Add products in the Inventory tab to start selling." />
                    ) : filtered.length === 0 ? (
                        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', padding: '12px' }}>No product matches "{search}".</p>
                    ) : (
                        <div className="product-grid">
                            {filtered.map((p) => {
                                const out = p.track_stock && p.stock <= 0;
                                return (
                                    <button key={p.id} className="product-tile" disabled={out} onClick={() => addProduct(p)}>
                                        <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>{p.name}</div>
                                        <div className="mono" style={{ fontSize: '13px', color: 'var(--secondary)' }}>{formatCurrency(p.selling_price)}</div>
                                        <div style={{ fontSize: '11px', marginTop: '2px', color: out ? 'var(--danger)' : p.low_stock ? 'var(--warning)' : 'var(--text-secondary)' }}>
                                            {!p.track_stock ? 'Service / no stock' : out ? 'Out of stock' : `${p.stock} ${p.unit || ''} left`}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                    {flexible && (
                        <div style={{ marginTop: '10px' }}>
                            <Button variant="outline" size="small" onClick={() => setShowCustom(true)} style={{ width: 'auto' }}>
                                <FaPlus /> Custom item
                            </Button>
                        </div>
                    )}
                </div>

                {/* ---------- cart + payment ---------- */}
                <div>
                    <div className="card">
                        <h3 style={{ fontSize: '14px', marginBottom: '8px' }}>Cart {cart.length > 0 && `(${cart.length})`}</h3>
                        {cart.length === 0 ? (
                            <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Tap a product to add it.</p>
                        ) : cart.map((l) => (
                            <div key={l.key} style={{ padding: '8px 0', borderBottom: '1px solid rgba(51,65,85,0.5)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', fontSize: '13px' }}>
                                    <span style={{ fontWeight: 600 }}>{l.name}</span>
                                    <span className="mono">{formatCurrency((Number(l.quantity) || 0) * (Number(l.unit_price) || 0))}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
                                    <button className="chip" onClick={() => setQty(l.key, Number(l.quantity) - 1)} aria-label="Decrease"><FaMinus /></button>
                                    <input className="input" type="number" min="0" step="any" value={l.quantity} onChange={(e) => setQty(l.key, e.target.value)}
                                        style={{ width: '70px', padding: '6px 8px', textAlign: 'center' }} />
                                    <button className="chip" onClick={() => setQty(l.key, Number(l.quantity) + 1)} aria-label="Increase"><FaPlus /></button>
                                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>@</span>
                                    <input className="input" type="number" min="0" step="any" value={l.unit_price} onChange={(e) => setPrice(l.key, e.target.value)} readOnly={!flexible} title={flexible ? undefined : 'Price is set by the owner'}
                                        style={{ width: '90px', padding: '6px 8px' }} />
                                    <button className="chip" onClick={() => removeLine(l.key)} aria-label="Remove" style={{ marginLeft: 'auto', color: 'var(--danger)' }}><FaTrash /></button>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="card">
                        <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                            {flexible && (
                                <div style={{ flex: 1 }}>
                                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Discount (KSh)</label>
                                    <input className="input" type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="0" />
                                </div>
                            )}
                            <div style={{ flex: 1 }}>
                                <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Tax (%)</label>
                                <input className="input" type="number" min="0" value={taxPercent} onChange={(e) => setTaxPercent(e.target.value)} placeholder="0" />
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                            <div style={{ flex: 1 }}>
                                <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Customer</label>
                                <div style={{ display: 'flex', gap: '6px' }}>
                                    <select className="input" style={{ appearance: 'auto' }} value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                                        <option value="">Walk-in</option>
                                        {customers.map((c) => <option key={c.id} value={c.id}>{c.name}{c.balance > 0 ? ` (owes ${formatCurrency(c.balance)})` : ''}</option>)}
                                    </select>
                                    <button className="chip" onClick={() => setShowNewCustomer(true)} aria-label="New customer"><FaUserPlus /></button>
                                </div>
                            </div>
                            {!staff && (
                                <div style={{ flex: 1 }}>
                                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Served by</label>
                                    <select className="input" style={{ appearance: 'auto' }} value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
                                        <option value="">Not set</option>
                                        {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                                    </select>
                                </div>
                            )}
                        </div>

                        <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Payment</label>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', margin: '4px 0 8px' }}>
                            {[...PAYMENT_METHODS, { value: 'credit', label: 'Credit' }].map((m) => (
                                <button key={m.value} className={`chip ${method === m.value ? 'active' : ''}`} onClick={() => setMethod(m.value)}>{m.label}</button>
                            ))}
                        </div>

                        {!isCredit && (
                            <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                                <div style={{ flex: 1 }}>
                                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Amount received</label>
                                    <input className="input" type="number" min="0" value={tendered} onChange={(e) => setTendered(e.target.value)} placeholder={String(total)} />
                                </div>
                                {(method === 'mpesa' || method === 'bank' || method === 'card') && (
                                    <div style={{ flex: 1 }}>
                                        <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{method === 'mpesa' ? 'M-Pesa code' : 'Reference'}</label>
                                        <input className="input" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="e.g. QGH7XXXX" />
                                    </div>
                                )}
                            </div>
                        )}

                        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '8px', fontSize: '13px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Subtotal</span><span className="mono">{formatCurrency(subtotal)}</span></div>
                            {discountValue > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Discount</span><span className="mono">-{formatCurrency(discountValue)}</span></div>}
                            {tax > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Tax</span><span className="mono">{formatCurrency(tax)}</span></div>}
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px', fontWeight: 700, margin: '6px 0' }}><span>Total</span><span className="mono">{formatCurrency(total)}</span></div>
                            {change > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success)' }}><span>Change</span><span className="mono">{formatCurrency(change)}</span></div>}
                            {balance > 0 && total > 0 && (
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--warning)' }}>
                                    <span>On credit{selectedCustomer ? ` (${selectedCustomer.name})` : ''}</span><span className="mono">{formatCurrency(balance)}</span>
                                </div>
                            )}
                        </div>

                        <Button fullWidth size="large" onClick={checkout} disabled={submitting || cart.length === 0} style={{ marginTop: '12px' }}>
                            {submitting ? 'Processing...' : `Charge ${formatCurrency(total)}`}
                        </Button>
                        {cart.length > 0 && <Button fullWidth variant="outline" onClick={resetSale} style={{ marginTop: '8px' }}>Clear cart</Button>}
                    </div>
                </div>
            </div>

            <SectionTitle>{staff ? 'My sales today' : 'Recent sales'}</SectionTitle>
            {recent.length === 0 ? (
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{staff ? 'You have not recorded any sales today.' : 'No sales at this branch yet.'}</p>
            ) : recent.map((s) => (
                <div key={s.id} className="card" style={{ cursor: 'pointer', padding: '10px 12px' }} onClick={() => openReceipt(s.id)}>
                    <div className="list-row">
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '13px', fontWeight: 600 }}>
                                {s.receipt_no}{' '}
                                {s.status === 'voided' && <span className="badge" style={{ background: 'var(--danger)' }}>voided</span>}
                                {s.status !== 'voided' && s.total - s.amount_paid > 0.009 && <span className="badge" style={{ background: 'var(--warning)' }}>owing</span>}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                {formatDateTime(s.created_at)} • {s.item_count} item{s.item_count === 1 ? '' : 's'} • {methodLabel(s.payment_method)}
                                {s.customer_name && ` • ${s.customer_name}`}
                                {!staff && s.recorded_by && ` • by ${s.recorded_by}`}
                            </div>
                        </div>
                        <div className="mono" style={{ fontSize: '13px', textDecoration: s.status === 'voided' ? 'line-through' : 'none' }}>{formatCurrency(s.total)}</div>
                    </div>
                </div>
            ))}

            <Modal isOpen={!!receipt} onClose={() => setReceipt(null)} title={receipt ? `Receipt ${receipt.receipt_no}` : ''}>
                {receipt && <Receipt sale={receipt} businessName={business?.name} onClose={() => setReceipt(null)} onVoid={staff ? undefined : voidSale} />}
            </Modal>

            <Modal isOpen={showCustom} onClose={() => setShowCustom(false)} title="Custom item" size="small">
                <FieldsForm
                    fields={[
                        { name: 'name', label: 'Item or service', required: true },
                        { name: 'unit_price', label: 'Price (KSh)', type: 'number', required: true, half: true },
                        { name: 'quantity', label: 'Quantity', type: 'number', default: 1, required: true, half: true }
                    ]}
                    submitLabel="Add to cart"
                    onCancel={() => setShowCustom(false)}
                    onSubmit={async (v) => {
                        setCart((prev) => [...prev, { key: `c${Date.now()}`, product_id: null, name: v.name, unit_price: v.unit_price, quantity: v.quantity || 1, track_stock: false, stock: 0 }]);
                        setShowCustom(false);
                    }}
                />
            </Modal>

            <Modal isOpen={showNewCustomer} onClose={() => setShowNewCustomer(false)} title="New customer" size="small">
                <FieldsForm
                    fields={[
                        { name: 'name', label: 'Name', required: true },
                        { name: 'phone', label: 'Phone', type: 'tel' }
                    ]}
                    submitLabel="Add customer"
                    onCancel={() => setShowNewCustomer(false)}
                    onSubmit={async (v) => {
                        const data = await api.post('/customers', v);
                        setCustomers((prev) => [...prev, data.customer].sort((a, b) => a.name.localeCompare(b.name)));
                        setCustomerId(String(data.customer.id));
                        setShowNewCustomer(false);
                    }}
                />
            </Modal>
        </div>
    );
};

export default SellTab;
