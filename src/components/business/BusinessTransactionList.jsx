import React, { useState } from 'react';
import api from '../../utils/api';
import { formatCurrency, formatDateShort, getTypeEmoji } from '../../utils/formatters';
import { FaPlus, FaTrash, FaChevronDown, FaChevronUp } from 'react-icons/fa';
import Button from '../shared/Button';
import Modal from '../shared/Modal';
import BusinessTransactionForm from './BusinessTransactionForm';

const BusinessTransactionList = ({ businessId, transactions, onRefresh }) => {
    const [expanded, setExpanded] = useState({});
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this transaction?')) return;
        setLoading(true);
        try {
            await api.delete(`/business/transactions/${id}`);
            onRefresh();
        } catch (err) {
            console.error('Delete failed:', err);
        } finally {
            setLoading(false);
        }
    };

    const toggleExpand = (id) => {
        setExpanded(prev => ({ ...prev, [id]: !prev[id] }));
    };

    if (transactions.length === 0) {
        return (
            <div className="card" style={{ textAlign: 'center', padding: '20px' }}>
                <p style={{ color: 'var(--text-secondary)' }}>No business transactions yet</p>
                <Button variant="outline" onClick={() => setShowForm(true)} style={{ marginTop: '12px' }}>
                    <FaPlus /> Add Transaction
                </Button>
                <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Add Transaction">
                    <BusinessTransactionForm businessId={businessId} onSuccess={() => { setShowForm(false); onRefresh(); }} onCancel={() => setShowForm(false)} />
                </Modal>
            </div>
        );
    }

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h3 style={{ fontSize: '14px' }}>Transactions ({transactions.length})</h3>
                <Button variant="outline" size="small" onClick={() => setShowForm(true)}>
                    <FaPlus /> Add
                </Button>
            </div>

            {transactions.slice(0, 20).map((tx) => (
                <div key={tx.id} className="card" style={{ padding: '12px', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }} onClick={() => toggleExpand(tx.id)}>
                        <span style={{ fontSize: '24px' }}>{getTypeEmoji(tx.type)}</span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: '500', fontSize: '14px' }}>{tx.counterparty || 'Unknown'}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                {formatDateShort(tx.transaction_date)}
                                {tx.category && (
                                    <span style={{ marginLeft: '8px', padding: '2px 8px', borderRadius: '12px', background: 'rgba(59,130,246,0.1)', color: 'var(--secondary)', fontSize: '10px' }}>
                                        {tx.category}
                                    </span>
                                )}
                            </div>
                        </div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '15px', fontWeight: '600', color: ['income', 'received'].includes(tx.type) ? 'var(--success)' : 'var(--danger)' }}>
                            {['income', 'received'].includes(tx.type) ? '+' : '-'}{formatCurrency(tx.amount)}
                        </div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>
                            {expanded[tx.id] ? <FaChevronUp /> : <FaChevronDown />}
                        </div>
                    </div>
                    {expanded[tx.id] && (
                        <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border-color)' }}>
                            <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                                {tx.description && <p>📝 {tx.description}</p>}
                            </div>
                            <Button variant="danger" size="small" onClick={() => handleDelete(tx.id)} disabled={loading} style={{ marginTop: '8px', width: 'auto' }}>
                                <FaTrash /> Delete
                            </Button>
                        </div>
                    )}
                </div>
            ))}

            <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Add Transaction">
                <BusinessTransactionForm businessId={businessId} onSuccess={() => { setShowForm(false); onRefresh(); }} onCancel={() => setShowForm(false)} />
            </Modal>
        </div>
    );
};

export default BusinessTransactionList;