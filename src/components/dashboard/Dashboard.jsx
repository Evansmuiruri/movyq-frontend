import React, { useEffect, useState } from 'react';
import BrandMark from '../shared/BrandMark';
import { useTransactions } from '../../context/TransactionContext';
import { useAuth } from '../../context/AuthContext';
import SummaryCards from './SummaryCards';
import CategoryChart from './CategoryChart';
import TransactionList from '../transactions/TransactionList';
import ParseModal from '../transactions/ParseModal';
import { FaPlus } from 'react-icons/fa';

const Dashboard = () => {
  const { transactions, summary, insights, anomalies, loading, loadTransactions } = useTransactions();
  const { user, logout } = useAuth();
  const [showParseModal, setShowParseModal] = useState(false);
  const [period, setPeriod] = useState('month');

  useEffect(() => {
    loadTransactions(period);
  }, [loadTransactions, period]);

  return (
    <div className="app-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0', borderBottom: '1px solid var(--border-color)', marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <BrandMark size={36} />
          <div>
            <h1 style={{ fontSize: '20px' }}>MovyQ</h1>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Welcome back, {user?.name || 'User'}</p>
          </div>
        </div>
        <button onClick={logout} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '14px' }}>Logout</button>
      </div>

      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        {['week', 'month', 'quarter'].map((p) => (
          <button key={p} onClick={() => setPeriod(p)} style={{ padding: '6px 16px', borderRadius: '20px', border: period === p ? '2px solid var(--secondary)' : '1px solid var(--border-color)', background: period === p ? 'rgba(59,130,246,0.1)' : 'transparent', color: period === p ? 'var(--secondary)' : 'var(--text-secondary)', cursor: 'pointer', fontSize: '12px', fontWeight: period === p ? '600' : '400' }}>
            {p.charAt(0).toUpperCase() + p.slice(1)}
          </button>
        ))}
      </div>

      <SummaryCards summary={summary} loading={loading} />

      {insights && insights.length > 0 && (
        <div className="card" style={{ background: 'rgba(59,130,246,0.05)', borderColor: 'rgba(59,130,246,0.2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{ fontSize: '20px' }}>🤖</span>
            <h3 style={{ fontSize: '14px', color: 'var(--secondary)' }}>AI Insights</h3>
          </div>
          {insights.map((insight, index) => <p key={index} style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>{insight}</p>)}
        </div>
      )}

      {anomalies && anomalies.length > 0 && (
        <div className="card" style={{ borderColor: 'rgba(239,68,68,0.3)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{ fontSize: '20px' }}>⚠️</span>
            <h3 style={{ fontSize: '14px', color: 'var(--danger)' }}>Unusual Transactions</h3>
          </div>
          {anomalies.slice(0, 3).map((tx) => <div key={tx.id} style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>KSh {tx.amount.toLocaleString()} - {tx.counterparty || 'Unknown'}</div>)}
        </div>
      )}

      <CategoryChart summary={summary} loading={loading} />
      <TransactionList transactions={transactions} loading={loading} />

      <button className="fab" onClick={() => setShowParseModal(true)}><FaPlus /></button>
      <ParseModal isOpen={showParseModal} onClose={() => setShowParseModal(false)} />
    </div>
  );
};

export default Dashboard;