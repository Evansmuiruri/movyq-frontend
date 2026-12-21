import React, { useState, useEffect } from 'react';
import { useTransactions } from '../../context/TransactionContext';
import { formatCurrency } from '../../utils/formatters';
import { FaChartLine, FaArrowUp, FaArrowDown } from 'react-icons/fa';

const SpendingTrends = () => {
    const [trends, setTrends] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [module, setModule] = useState('personal');
    const { transactions } = useTransactions();

    useEffect(() => {
        // Use transaction data to calculate trends locally
        calculateTrends();
    }, [transactions, module]);

    const calculateTrends = () => {
        if (!transactions || transactions.length === 0) {
            setTrends(null);
            setLoading(false);
            return;
        }

        // Filter transactions by module type
        let filtered = transactions;
        if (module === 'business') {
            // For demo, we'll just use all transactions
            // In production, this would come from business API
        }

        // Get last 30 days
        const today = new Date();
        const thirtyDaysAgo = new Date(today);
        thirtyDaysAgo.setDate(today.getDate() - 30);

        const recentTransactions = filtered.filter(tx => 
            new Date(tx.transaction_date) >= thirtyDaysAgo
        );

        // Group by day
        const dailyData = {};
        recentTransactions.forEach(tx => {
            const date = new Date(tx.transaction_date).toISOString().split('T')[0];
            if (!dailyData[date]) {
                dailyData[date] = { income: 0, expenses: 0, count: 0 };
            }
            if (['received', 'deposit'].includes(tx.type)) {
                dailyData[date].income += tx.amount;
            } else {
                dailyData[date].expenses += tx.amount;
            }
            dailyData[date].count += 1;
        });

        const days = Object.keys(dailyData).sort();
        const data = days.map(date => ({
            date,
            income: dailyData[date].income,
            expenses: dailyData[date].expenses,
            count: dailyData[date].count
        }));

        // Calculate totals
        const totalIncome = data.reduce((sum, d) => sum + d.income, 0);
        const totalExpenses = data.reduce((sum, d) => sum + d.expenses, 0);
        const avgDailyExpense = data.length > 0 ? totalExpenses / data.length : 0;

        setTrends({
            data,
            summary: {
                total_income: totalIncome,
                total_expenses: totalExpenses,
                average_daily_expense: avgDailyExpense,
                days: data.length
            }
        });
        setLoading(false);
    };

    if (loading) {
        return <div style={{ textAlign: 'center', padding: '20px' }}><div className="spinner" /></div>;
    }

    if (!trends || trends.data.length === 0) {
        return (
            <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
                <p style={{ fontSize: '40px', marginBottom: '8px' }}>📊</p>
                <h3>No spending data</h3>
                <p style={{ color: 'var(--text-secondary)' }}>Add transactions to see spending trends</p>
            </div>
        );
    }

    return (
        <div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', overflowX: 'auto' }}>
                {['personal', 'business', 'agriculture', 'dairy'].map((m) => (
                    <button
                        key={m}
                        onClick={() => setModule(m)}
                        style={{
                            padding: '6px 16px',
                            borderRadius: '20px',
                            border: module === m ? '2px solid var(--secondary)' : '1px solid var(--border-color)',
                            background: module === m ? 'rgba(59,130,246,0.1)' : 'transparent',
                            color: module === m ? 'var(--secondary)' : 'var(--text-secondary)',
                            cursor: 'pointer',
                            fontSize: '12px',
                            whiteSpace: 'nowrap'
                        }}
                    >
                        {m.charAt(0).toUpperCase() + m.slice(1)}
                    </button>
                ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '12px', marginBottom: '16px' }}>
                <div className="card" style={{ padding: '12px', textAlign: 'center' }}>
                    <div style={{ fontSize: '20px', marginBottom: '4px', color: 'var(--success)' }}><FaArrowUp /></div>
                    <div style={{ fontSize: '16px', fontWeight: '600', fontFamily: 'var(--font-mono)' }}>{formatCurrency(trends.summary.total_income)}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Total Income</div>
                </div>
                <div className="card" style={{ padding: '12px', textAlign: 'center' }}>
                    <div style={{ fontSize: '20px', marginBottom: '4px', color: 'var(--danger)' }}><FaArrowDown /></div>
                    <div style={{ fontSize: '16px', fontWeight: '600', fontFamily: 'var(--font-mono)' }}>{formatCurrency(trends.summary.total_expenses)}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Total Expenses</div>
                </div>
                <div className="card" style={{ padding: '12px', textAlign: 'center' }}>
                    <div style={{ fontSize: '20px', marginBottom: '4px', color: 'var(--secondary)' }}><FaChartLine /></div>
                    <div style={{ fontSize: '16px', fontWeight: '600', fontFamily: 'var(--font-mono)' }}>{formatCurrency(trends.summary.average_daily_expense)}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Avg Daily Expense</div>
                </div>
            </div>

            <div className="card">
                <h4 style={{ fontSize: '14px', marginBottom: '12px' }}>Daily Spending</h4>
                <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                    {trends.data.slice(-14).map((day, index) => (
                        <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '6px 0', borderBottom: '1px solid var(--border-color)' }}>
                            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', width: '80px' }}>
                                {new Date(day.date).toLocaleDateString()}
                            </div>
                            <div style={{ flex: 1 }}>
                                <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                                    <div style={{ 
                                        height: '8px', 
                                        background: 'var(--success)',
                                        width: `${Math.min(100, (day.income / (day.income + day.expenses || 1)) * 100)}%`,
                                        borderRadius: '4px'
                                    }} />
                                    <div style={{ 
                                        height: '8px', 
                                        background: 'var(--danger)',
                                        width: `${Math.min(100, (day.expenses / (day.income + day.expenses || 1)) * 100)}%`,
                                        borderRadius: '4px'
                                    }} />
                                </div>
                            </div>
                            <div style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', textAlign: 'right' }}>
                                <span style={{ color: 'var(--success)' }}>{formatCurrency(day.income)}</span>
                                {' / '}
                                <span style={{ color: 'var(--danger)' }}>{formatCurrency(day.expenses)}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default SpendingTrends;