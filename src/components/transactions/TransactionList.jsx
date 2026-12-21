import React, { useState } from 'react';
import { useTransactions } from '../../context/TransactionContext';
import { formatCurrency, formatDateShort, getTypeEmoji, timeAgo } from '../../utils/formatters';
import { FaChevronDown, FaChevronUp, FaTag, FaTrash } from 'react-icons/fa';

const TransactionList = ({ transactions, loading }) => {
  const [expanded, setExpanded] = useState({});
  const [editingCategory, setEditingCategory] = useState(null);
  const { updateCategory, deleteTransaction } = useTransactions();

  if (loading && transactions.length === 0) return <div style={{ textAlign: 'center', padding: '24px' }}><div className="spinner" style={{ margin: '0 auto' }} /><p style={{ marginTop: '12px', color: 'var(--text-secondary)' }}>Loading...</p></div>;
  if (transactions.length === 0) return <div className="card" style={{ textAlign: 'center', padding: '32px' }}><p style={{ fontSize: '40px', marginBottom: '8px' }}>📭</p><h3 style={{ fontSize: '16px' }}>No transactions yet</h3><p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Paste an M-Pesa SMS to get started</p></div>;

  return <div style={{ marginTop: '16px' }}>
    <h3 style={{ fontSize: '14px', marginBottom: '12px' }}>Recent Transactions ({transactions.length})</h3>
    {transactions.slice(0, 20).map((tx) => (
      <div key={tx.id} className="card" style={{ padding: '12px', marginBottom: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }} onClick={() => setExpanded(prev => ({ ...prev, [tx.id]: !prev[tx.id] }))}>
          <span style={{ fontSize: '24px' }}>{getTypeEmoji(tx.type)}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: '500', fontSize: '14px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tx.counterparty || 'Unknown'}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>{formatDateShort(tx.transaction_date)}</span><span>•</span><span>{timeAgo(tx.transaction_date)}</span>
              {tx.category && <span style={{ padding: '2px 8px', borderRadius: '12px', background: 'rgba(59,130,246,0.1)', color: 'var(--secondary)', fontSize: '10px' }}>{tx.category}</span>}
            </div>
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '15px', fontWeight: '600', color: ['sent','airtime','till','withdraw'].includes(tx.type) ? 'var(--danger)' : 'var(--success)' }}>
            {['sent','airtime','till','withdraw'].includes(tx.type) ? '-' : '+'}{formatCurrency(tx.amount)}
          </div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>{expanded[tx.id] ? <FaChevronUp /> : <FaChevronDown />}</div>
        </div>
        {expanded[tx.id] && (
          <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border-color)', fontSize: '13px' }}>
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
              <div><span style={{ color: 'var(--text-secondary)' }}>Type:</span> <span style={{ fontWeight: '500' }}>{tx.type}</span></div>
              <div><span style={{ color: 'var(--text-secondary)' }}>Amount:</span> <span style={{ fontFamily: 'var(--font-mono)', fontWeight: '600' }}>{formatCurrency(tx.amount)}</span></div>
            </div>
            <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Category:</span>
              {editingCategory === tx.id ? (
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flex: 1 }}>
                  <input type="text" className="input" defaultValue={tx.category || ''} style={{ padding: '6px 10px', fontSize: '12px', flex: 1 }}
                    onKeyDown={(e) => { if (e.key === 'Enter') updateCategory(tx.id, e.target.value); if (e.key === 'Escape') setEditingCategory(null); }} autoFocus />
                  <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '12px', width: 'auto' }} onClick={(e) => { const input = e.target.closest('div').querySelector('input'); updateCategory(tx.id, input.value); }}>Save</button>
                  <button className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '12px', width: 'auto' }} onClick={() => setEditingCategory(null)}>Cancel</button>
                </div>
              ) : (
                <>
                  <span style={{ padding: '2px 10px', borderRadius: '12px', background: 'rgba(59,130,246,0.1)', color: 'var(--secondary)', fontSize: '12px' }}>{tx.category || 'Uncategorized'}</span>
                  <button style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '12px' }} onClick={() => setEditingCategory(tx.id)}><FaTag /> Edit</button>
                </>
              )}
              <button style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: '12px', opacity: 0.6 }} onClick={() => deleteTransaction(tx.id)}><FaTrash /></button>
            </div>
            {tx.raw_message && <div style={{ marginTop: '8px', padding: '8px', background: 'var(--bg-primary)', borderRadius: '4px', fontSize: '11px', color: 'var(--text-secondary)', fontFamily: 'monospace', wordBreak: 'break-all' }}>{tx.raw_message}</div>}
          </div>
        )}
      </div>
    ))}
  </div>;
};

export default TransactionList;