import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { FaArrowUp, FaArrowDown, FaWallet } from 'react-icons/fa';
import Button from '../shared/Button';
import BusinessTransactionList from './BusinessTransactionList';

const BusinessDashboard = ({ businessId, onClose }) => {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);
    const [period, setPeriod] = useState('month');
    const [error, setError] = useState('');

    useEffect(() => {
        loadData();
    }, [businessId, period]);

    const loadData = async () => {
        setLoading(true);
        setError('');
        try {
            const [plResponse, txResponse] = await Promise.all([
                api.get(`/business/${businessId}/profit-loss?period=${period}`),
                api.get(`/business/${businessId}/transactions`)
            ]);
            
            setData({
                profit_loss: plResponse.data.profit_loss,
                business: plResponse.data.business,
                transactions: txResponse.data.transactions || [],
                period: plResponse.data.period
            });
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load business data');
        } finally {
            setLoading(false);
        }
    };

    const handlePeriodChange = (newPeriod) => {
        setPeriod(newPeriod);
    };

    if (loading && !data) {
        return (
            <div style={{ textAlign: 'center', padding: '40px' }}>
                <div className="spinner" style={{ margin: '0 auto' }} />
            </div>
        );
    }

    if (error) {
        return (
            <div style={{ color: 'var(--danger)', textAlign: 'center', padding: '20px' }}>
                {error}
            </div>
        );
    }

    const pl = data?.profit_loss || { total_income: 0, total_expenses: 0, net_profit: 0, profit_margin: 0 };
    const business = data?.business || {};

    return (
        <div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
                {['week', 'month', 'quarter', 'year'].map((p) => (
                    <button
                        key={p}
                        onClick={() => handlePeriodChange(p)}
                        style={{
                            padding: '6px 16px',
                            borderRadius: '20px',
                            border: period === p ? '2px solid var(--secondary)' : '1px solid var(--border-color)',
                            background: period === p ? 'rgba(59,130,246,0.1)' : 'transparent',
                            color: period === p ? 'var(--secondary)' : 'var(--text-secondary)',
                            cursor: 'pointer',
                            fontSize: '12px',
                            fontWeight: period === p ? '600' : '400'
                        }}
                    >
                        {p.charAt(0).toUpperCase() + p.slice(1)}
                    </button>
                ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '12px', marginBottom: '16px' }}>
                <div className="card" style={{ padding: '12px', textAlign: 'center' }}>
                    <div style={{ fontSize: '20px', marginBottom: '4px', color: 'var(--success)' }}><FaArrowUp /></div>
                    <div style={{ fontSize: '16px', fontWeight: '600', fontFamily: 'var(--font-mono)' }}>{formatCurrency(pl.total_income || 0)}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Income</div>
                </div>
                <div className="card" style={{ padding: '12px', textAlign: 'center' }}>
                    <div style={{ fontSize: '20px', marginBottom: '4px', color: 'var(--danger)' }}><FaArrowDown /></div>
                    <div style={{ fontSize: '16px', fontWeight: '600', fontFamily: 'var(--font-mono)' }}>{formatCurrency(pl.total_expenses || 0)}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Expenses</div>
                </div>
                <div className="card" style={{ padding: '12px', textAlign: 'center' }}>
                    <div style={{ fontSize: '20px', marginBottom: '4px', color: (pl.net_profit || 0) >= 0 ? 'var(--success)' : 'var(--danger)' }}><FaWallet /></div>
                    <div style={{ fontSize: '16px', fontWeight: '600', fontFamily: 'var(--font-mono)' }}>{formatCurrency(pl.net_profit || 0)}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Net Profit</div>
                </div>
            </div>

            <div className="card" style={{ marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <span>Profit Margin: <strong>{pl.profit_margin?.toFixed(1) || 0}%</strong></span>
                    <span>Transactions: <strong>{pl.total_transactions || 0}</strong></span>
                    <span>Income: <strong>{pl.income_count || 0}</strong></span>
                    <span>Expenses: <strong>{pl.expense_count || 0}</strong></span>
                </div>
            </div>

            <BusinessTransactionList businessId={businessId} transactions={data?.transactions || []} onRefresh={loadData} />
        </div>
    );
};

export default BusinessDashboard;