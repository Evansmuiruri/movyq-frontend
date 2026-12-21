import React, { useState } from 'react';
import { useTransactions } from '../../context/TransactionContext';
import { FaTimes } from 'react-icons/fa';
import { formatCurrency } from '../../utils/formatters';
import CaptureBar from '../shared/CaptureBar';

const ParseModal = ({ isOpen, onClose }) => {
  const [message, setMessage] = useState('');
  const [parsed, setParsed] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { parseTransaction, loadTransactions } = useTransactions();

  if (!isOpen) return null;

  const handleParse = async () => {
    if (!message.trim()) { setError('Please paste an SMS message'); return; }
    setLoading(true); setError(''); setParsed(null);
    const result = await parseTransaction(message);
    if (result.success) setParsed(result.transaction);
    else setError(result.error || 'Failed to parse SMS');
    setLoading(false);
  };

  const handleConfirm = () => { loadTransactions(); onClose(); setMessage(''); setParsed(null); setError(''); };
  const handleClose = () => { onClose(); setMessage(''); setParsed(null); setError(''); };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }} onClick={handleClose}>
      <div className="torn-receipt" style={{ maxWidth: '440px', width: '100%', maxHeight: '90vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
        <button onClick={handleClose} style={{ position: 'absolute', top: '12px', right: '12px', background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '20px', cursor: 'pointer', zIndex: 10 }}><FaTimes /></button>
        <div style={{ paddingTop: '8px' }}>
          <h2 style={{ fontSize: '18px', marginBottom: '4px' }}>📄 Paste SMS</h2>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>Paste your M-Pesa SMS to automatically log the transaction</p>
          <CaptureBar kind="text" voice={false} title="Or read it from a screenshot or photo of the message" hint="an M-Pesa confirmation message" onApply={(r) => { setMessage(r.text); setParsed(null); setError(''); }} />
          <div style={{ marginBottom: '16px' }}>
            <textarea className="input" placeholder="Paste your M-Pesa SMS here..." value={message} onChange={(e) => setMessage(e.target.value)} rows={4} style={{ resize: 'vertical', minHeight: '100px', fontFamily: 'var(--font-body)', lineHeight: '1.5' }} />
          </div>
          {error && <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '10px', borderRadius: '8px', marginBottom: '12px', fontSize: '13px' }}>{error}</div>}
          <button className="btn btn-primary" onClick={handleParse} disabled={loading || !message.trim()}>{loading ? '⏳ Parsing...' : '📝 Parse SMS'}</button>
          {parsed && <div style={{ marginTop: '16px', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '16px', background: 'rgba(34,197,94,0.05)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <div><div style={{ fontWeight: '600', fontSize: '16px' }}>{formatCurrency(parsed.amount)}</div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{parsed.counterparty || 'Unknown'} • {parsed.type}</div></div>
              <span style={{ marginLeft: 'auto', padding: '4px 12px', borderRadius: '20px', fontSize: '11px', background: 'rgba(59,130,246,0.1)', color: 'var(--secondary)' }}>{parsed.category || 'Uncategorized'}</span>
            </div>
            <button className="btn btn-primary" onClick={handleConfirm} style={{ marginTop: '12px' }}>✅ Confirm & Save</button>
          </div>}
          <div style={{ marginTop: '16px', fontSize: '12px', color: 'var(--text-secondary)', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
            <p>📌 Supports: Sent, Received, Airtime, Till, Withdrawal, Deposit</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ParseModal;