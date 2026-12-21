import React, { useState, useEffect, useMemo } from 'react';
import { FaArrowDown, FaArrowUp } from 'react-icons/fa';
import { formatCurrency } from '../../../utils/formatters';
import { bizApi, errMsg, formatDateTime, localDateStr } from './bizApi';
import { Loading, ErrorBanner, Empty, Stat, Chips, methodLabel } from './ui';

const KINDS = [
    { value: '', label: 'All' },
    { value: 'sale', label: 'Sales' },
    { value: 'customer_payment', label: 'Debt received' },
    { value: 'supplier_payment', label: 'Supplier payments' },
    { value: 'salary', label: 'Salaries' },
    { value: 'refund', label: 'Refunds' }
];
const KIND_LABEL = { sale: 'Sale', customer_payment: 'Debt payment', supplier_payment: 'Supplier payment', salary: 'Salary', refund: 'Refund' };
const PERIODS = [
    { value: 'today', label: 'Today' },
    { value: 'week', label: '7 days' },
    { value: 'month', label: '30 days' },
    { value: 'all', label: 'All time' }
];

const PaymentsTab = ({ businessId }) => {
    const api = useMemo(() => bizApi(businessId), [businessId]);
    const [period, setPeriod] = useState('today');
    const [kind, setKind] = useState('');
    const [payments, setPayments] = useState([]);
    const [totals, setTotals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let alive = true;
        setLoading(true);
        const params = { limit: 200 };
        if (kind) params.kind = kind;
        if (period === 'today') params.startDate = localDateStr(0);
        if (period === 'week') params.startDate = localDateStr(-6);
        if (period === 'month') params.startDate = localDateStr(-29);
        api.get('/payments', params)
            .then((d) => { if (alive) { setPayments(d.payments || []); setTotals(d.totals || []); } })
            .catch((err) => alive && setError(errMsg(err, 'Failed to load payments')))
            .finally(() => alive && setLoading(false));
        return () => { alive = false; };
    }, [api, period, kind]);

    const byMethod = {};
    totals.forEach((t) => {
        byMethod[t.method] = byMethod[t.method] || { in: 0, out: 0 };
        byMethod[t.method][t.direction] = t.total;
    });
    const moneyIn = totals.filter((t) => t.direction === 'in').reduce((s, t) => s + t.total, 0);
    const moneyOut = totals.filter((t) => t.direction === 'out').reduce((s, t) => s + t.total, 0);

    const who = (p) => p.receipt_no || p.customer_name || p.supplier_name || p.employee_name || p.note || '';

    return (
        <div>
            <ErrorBanner message={error} onClose={() => setError('')} />
            <Chips options={PERIODS} value={period} onChange={setPeriod} />

            <div className="stat-grid">
                <Stat label="Money in" value={formatCurrency(moneyIn)} tone="success" />
                <Stat label="Money out" value={formatCurrency(moneyOut)} tone="danger" />
                <Stat label="Net" value={formatCurrency(moneyIn - moneyOut)} />
            </div>

            {Object.keys(byMethod).length > 0 && (
                <div className="card">
                    <h3 style={{ fontSize: '13px', marginBottom: '8px' }}>By payment method</h3>
                    {Object.entries(byMethod).map(([m, v]) => (
                        <div key={m} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '3px 0' }}>
                            <span>{methodLabel(m)}</span>
                            <span className="mono">
                                <span style={{ color: 'var(--success)' }}>+{formatCurrency(v.in)}</span>{' '}
                                <span style={{ color: 'var(--danger)' }}>-{formatCurrency(v.out)}</span>
                            </span>
                        </div>
                    ))}
                </div>
            )}

            <Chips options={KINDS} value={kind} onChange={setKind} />

            {loading ? <Loading /> : payments.length === 0 ? (
                <Empty icon="💵" title="No payments in this period" />
            ) : payments.map((p) => (
                <div key={p.id} className="card" style={{ padding: '10px 12px' }}>
                    <div className="list-row">
                        <div style={{ color: p.direction === 'in' ? 'var(--success)' : 'var(--danger)' }}>
                            {p.direction === 'in' ? <FaArrowDown /> : <FaArrowUp />}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '13px', fontWeight: 600 }}>{KIND_LABEL[p.kind] || p.kind}{who(p) ? ` • ${who(p)}` : ''}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                {formatDateTime(p.created_at)} • {methodLabel(p.method)}{p.reference ? ` • ${p.reference}` : ''}
                            </div>
                        </div>
                        <div className="mono" style={{ fontSize: '13px', color: p.direction === 'in' ? 'var(--success)' : 'var(--danger)' }}>
                            {p.direction === 'in' ? '+' : '-'}{formatCurrency(p.amount)}
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default PaymentsTab;
