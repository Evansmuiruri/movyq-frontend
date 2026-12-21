import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { formatCurrency, formatDateShort } from '../../utils/formatters';
import { FaPlus, FaEdit, FaTrash } from 'react-icons/fa';
import Button from '../shared/Button';
import Modal from '../shared/Modal';
import FeedCostForm from './FeedCostForm';

const FeedCostList = ({ animalId }) => {
    const [costs, setCosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingCost, setEditingCost] = useState(null);

    useEffect(() => { loadCosts(); }, [animalId]);

    const loadCosts = async () => {
        setLoading(true);
        try {
            const response = await api.get(`/dairy/animals/${animalId}/feed`);
            setCosts(response.data.feed_costs || []);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load feed costs');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this feed cost?')) return;
        try {
            await api.delete(`/dairy/feed/${id}`);
            loadCosts();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to delete feed cost');
        }
    };

    const total = costs.reduce((sum, c) => sum + (c.total_cost || 0), 0);

    if (loading && costs.length === 0) {
        return <div style={{ textAlign: 'center', padding: '20px' }}><div className="spinner" /></div>;
    }

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Total: {formatCurrency(total)}</p>
                <Button variant="outline" size="small" onClick={() => { setEditingCost(null); setShowForm(true); }}>
                    <FaPlus /> Add Feed Cost
                </Button>
            </div>

            {error && <div style={{ color: 'var(--danger)', marginBottom: '12px' }}>{error}</div>}

            {costs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '16px', color: 'var(--text-secondary)', fontSize: '13px' }}>No feed costs recorded yet</div>
            ) : (
                costs.map((c) => (
                    <div key={c.id} className="card" style={{ padding: '10px', marginBottom: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: '500', fontSize: '13px' }}>{c.feed_type} <span style={{ color: 'var(--text-secondary)', fontWeight: '400' }}>({c.category})</span></div>
                                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                    {c.quantity && `${c.quantity} ${c.unit || ''}`}{c.supplier && ` • ${c.supplier}`}{c.purchase_date && ` • ${formatDateShort(c.purchase_date)}`}
                                </div>
                            </div>
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: '600', color: 'var(--danger)' }}>{formatCurrency(c.total_cost)}</div>
                            <div style={{ display: 'flex', gap: '4px' }}>
                                <Button variant="outline" size="small" onClick={() => { setEditingCost(c); setShowForm(true); }} style={{ padding: '4px 6px', fontSize: '10px', width: 'auto' }}><FaEdit /></Button>
                                <Button variant="danger" size="small" onClick={() => handleDelete(c.id)} style={{ padding: '4px 6px', fontSize: '10px', width: 'auto' }}><FaTrash /></Button>
                            </div>
                        </div>
                    </div>
                ))
            )}

            <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editingCost ? 'Edit Feed Cost' : 'Add Feed Cost'}>
                <FeedCostForm animalId={animalId} cost={editingCost} onSuccess={() => { setShowForm(false); loadCosts(); }} onCancel={() => setShowForm(false)} />
            </Modal>
        </div>
    );
};

export default FeedCostList;
