import React from 'react';
import { formatCurrency } from '../../utils/formatters';
import { FaArrowUp, FaArrowDown, FaWallet } from 'react-icons/fa';

const SummaryCards = ({ summary, loading }) => {
  if (loading && !summary) {
    return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '12px', marginBottom: '16px' }}>
      {[1,2,3].map(i => <div key={i} className="card" style={{ minHeight: '80px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" style={{ width: '24px', height: '24px' }} /></div>)}
    </div>;
  }

  const data = summary?.summary || { total_income: 0, total_expenses: 0, balance: 0 };
  const cards = [
    { title: 'Income', value: formatCurrency(data.total_income || 0), icon: <FaArrowUp style={{ color: 'var(--success)' }} />, color: 'var(--success)' },
    { title: 'Expenses', value: formatCurrency(data.total_expenses || 0), icon: <FaArrowDown style={{ color: 'var(--danger)' }} />, color: 'var(--danger)' },
    { title: 'Balance', value: formatCurrency(data.balance || 0), icon: <FaWallet style={{ color: (data.balance || 0) >= 0 ? 'var(--success)' : 'var(--danger)' }} />, color: (data.balance || 0) >= 0 ? 'var(--success)' : 'var(--danger)' },
  ];

  return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '12px', marginBottom: '16px' }}>
    {cards.map((card, index) => <div key={index} className="card" style={{ padding: '12px', textAlign: 'center' }}>
      <div style={{ fontSize: '20px', marginBottom: '4px' }}>{card.icon}</div>
      <div style={{ fontSize: '16px', fontWeight: '600', fontFamily: 'var(--font-mono)' }}>{card.value}</div>
      <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{card.title}</div>
    </div>)}
  </div>;
};

export default SummaryCards;