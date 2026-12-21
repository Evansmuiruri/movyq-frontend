import React, { useState, useEffect, useMemo } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { formatCurrency } from '../../../utils/formatters';
import { bizApi, errMsg } from './bizApi';
import { Loading, ErrorBanner, Empty, Stat, Chips, SectionTitle, methodLabel } from './ui';

const PERIODS = [
    { value: 'today', label: 'Today' },
    { value: 'week', label: '7 days' },
    { value: 'month', label: 'Month' },
    { value: 'quarter', label: 'Quarter' },
    { value: 'year', label: 'Year' }
];

const ReportsTab = ({ businessId, branches }) => {
    const api = useMemo(() => bizApi(businessId), [businessId]);
    const [period, setPeriod] = useState('month');
    const [branch, setBranch] = useState('');
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let alive = true;
        setLoading(true);
        setError('');
        api.get('/reports', { period, branch_id: branch || undefined })
            .then((d) => alive && setData(d))
            .catch((err) => alive && setError(errMsg(err, 'Failed to load reports')))
            .finally(() => alive && setLoading(false));
        return () => { alive = false; };
    }, [api, period, branch]);

    const s = data?.summary;

    return (
        <div>
            <ErrorBanner message={error} onClose={() => setError('')} />
            <Chips options={PERIODS} value={period} onChange={setPeriod} />
            {branches.length > 1 && (
                <select className="input" style={{ appearance: 'auto', marginBottom: '12px' }} value={branch} onChange={(e) => setBranch(e.target.value)}>
                    <option value="">All branches</option>
                    {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
            )}

            {loading && !data ? <Loading label="Crunching numbers..." /> : !s ? null : (
                <>
                    <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '8px' }}>{data.start_date} to {data.end_date}</p>
                    <div className="stat-grid">
                        <Stat label="Sales" value={formatCurrency(s.revenue)} sub={`${s.sales_count} sale${s.sales_count === 1 ? '' : 's'}, avg ${formatCurrency(s.average_sale)}`} />
                        <Stat label="Gross profit" value={formatCurrency(s.gross_profit)} tone={s.gross_profit >= 0 ? 'success' : 'danger'} sub={`${s.gross_margin}% margin`} />
                        <Stat label="Expenses and salaries" value={formatCurrency(s.expenses + s.salaries)} sub={`Salaries ${formatCurrency(s.salaries)}`} />
                        <Stat label="Net profit" value={formatCurrency(s.net_profit)} tone={s.net_profit >= 0 ? 'success' : 'danger'} />
                    </div>

                    <div className="card">
                        <h3 style={{ fontSize: '13px', marginBottom: '8px' }}>Profit breakdown</h3>
                        {[
                            ['Gross sales', s.gross_sales],
                            ['Discounts', -s.discounts],
                            ['Tax collected', s.tax],
                            ['Cost of goods sold', -s.cogs],
                            ['Other income (manual entries)', s.other_income],
                            ['Expenses (Finance tab)', -s.expenses],
                            ['Salaries paid', -s.salaries]
                        ].map(([label, value]) => (
                            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '3px 0' }}>
                                <span>{label}</span><span className="mono">{value < 0 ? '-' : ''}{formatCurrency(Math.abs(value))}</span>
                            </div>
                        ))}
                        <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '6px' }}>
                            Net profit is gross sales less discounts and cost of goods, plus other income, less expenses and salaries. Tax collected is shown for reference and is not removed from sales.
                        </p>
                    </div>

                    {data.by_day.length > 0 && (
                        <>
                            <SectionTitle>Daily sales</SectionTitle>
                            <div className="card" style={{ padding: '12px 4px' }}>
                                <ResponsiveContainer width="100%" height={180}>
                                    <BarChart data={data.by_day.map((d) => ({ ...d, label: d.date.slice(5) }))}>
                                        <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 10 }} />
                                        <YAxis tick={{ fill: '#94A3B8', fontSize: 10 }} width={48} />
                                        <Tooltip formatter={(v) => formatCurrency(v)} contentStyle={{ background: '#1E293B', border: '1px solid #334155' }} />
                                        <Bar dataKey="revenue" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </>
                    )}

                    <SectionTitle>Best sellers</SectionTitle>
                    {data.top_products.length === 0 ? <Empty title="No sales in this period" /> : (
                        <div className="card table-scroll">
                            <table>
                                <thead><tr><th>Product</th><th className="num">Qty</th><th className="num">Sales</th><th className="num">Profit</th></tr></thead>
                                <tbody>
                                    {data.top_products.map((p) => (
                                        <tr key={p.name}><td>{p.name}</td><td className="num">{p.quantity}</td><td className="num">{formatCurrency(p.revenue)}</td><td className="num">{formatCurrency(p.profit)}</td></tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {data.by_branch.length > 1 && (
                        <>
                            <SectionTitle>By branch</SectionTitle>
                            <div className="card table-scroll">
                                <table>
                                    <thead><tr><th>Branch</th><th className="num">Sales</th><th className="num">Revenue</th></tr></thead>
                                    <tbody>{data.by_branch.map((b) => <tr key={b.id}><td>{b.name}</td><td className="num">{b.count}</td><td className="num">{formatCurrency(b.revenue)}</td></tr>)}</tbody>
                                </table>
                            </div>
                        </>
                    )}

                    {data.by_employee.length > 0 && (
                        <>
                            <SectionTitle>By cashier</SectionTitle>
                            <div className="card table-scroll">
                                <table>
                                    <thead><tr><th>Staff</th><th className="num">Sales</th><th className="num">Revenue</th></tr></thead>
                                    <tbody>{data.by_employee.map((e) => <tr key={e.name}><td>{e.name}</td><td className="num">{e.count}</td><td className="num">{formatCurrency(e.revenue)}</td></tr>)}</tbody>
                                </table>
                            </div>
                        </>
                    )}

                    {data.by_method.length > 0 && (
                        <>
                            <SectionTitle>Money by payment method</SectionTitle>
                            <div className="card table-scroll">
                                <table>
                                    <thead><tr><th>Method</th><th className="num">In</th><th className="num">Out</th></tr></thead>
                                    <tbody>{data.by_method.map((m) => <tr key={m.method}><td>{methodLabel(m.method)}</td><td className="num">{formatCurrency(m.money_in)}</td><td className="num">{formatCurrency(m.money_out)}</td></tr>)}</tbody>
                                </table>
                            </div>
                        </>
                    )}

                    <SectionTitle>Stock and balances</SectionTitle>
                    <div className="stat-grid">
                        <Stat label="Stock at cost" value={formatCurrency(data.inventory.cost_value)} />
                        <Stat label="Stock at retail" value={formatCurrency(data.inventory.retail_value)} />
                        <Stat label="Customers owe" value={formatCurrency(data.receivables)} tone={data.receivables > 0 ? 'warning' : undefined} />
                        <Stat label="You owe suppliers" value={formatCurrency(data.payables)} tone={data.payables > 0 ? 'warning' : undefined} />
                    </div>

                    {data.inventory.low_stock.length > 0 && (
                        <div className="card table-scroll">
                            <h3 style={{ fontSize: '13px', marginBottom: '8px' }}>Needs restocking</h3>
                            <table>
                                <thead><tr><th>Product</th><th className="num">In stock</th><th className="num">Alert at</th></tr></thead>
                                <tbody>
                                    {data.inventory.low_stock.map((p) => (
                                        <tr key={p.id}><td>{p.name}</td><td className="num" style={{ color: p.stock <= 0 ? 'var(--danger)' : 'var(--warning)' }}>{p.stock}</td><td className="num">{p.reorder_level}</td></tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default ReportsTab;
