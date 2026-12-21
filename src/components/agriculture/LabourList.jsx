import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { formatCurrency, formatDateShort } from '../../utils/formatters';
import { FaPlus, FaEdit, FaTrash, FaUserFriends } from 'react-icons/fa';
import Button from '../shared/Button';
import Modal from '../shared/Modal';
import LabourForm from './LabourForm';

const LabourList = ({ seasonId, onClose }) => {
    const [labour, setLabour] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingLabour, setEditingLabour] = useState(null);

    useEffect(() => {
        loadLabour();
    }, [seasonId]);

    const loadLabour = async () => {
        setLoading(true);
        try {
            const response = await api.get(`/agriculture/seasons/${seasonId}/labour`);
            setLabour(response.data.labour || []);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load labour records');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this labour record?')) return;
        try {
            await api.delete(`/agriculture/labour/${id}`);
            loadLabour();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to delete labour record');
        }
    };

    const totalWages = labour.reduce((sum, l) => sum + (l.total_wage || 0), 0);
    const unpaidWages = labour.filter((l) => l.payment_status !== 'paid').reduce((sum, l) => sum + (l.total_wage || 0), 0);

    if (loading && labour.length === 0) {
        return <div style={{ textAlign: 'center', padding: '20px' }}><div className="spinner" /></div>;
    }

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div>
                    <h3 style={{ fontSize: '14px' }}>Labour / Wages ({labour.length})</h3>
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                        Total: {formatCurrency(totalWages)}{unpaidWages > 0 && ` • Unpaid: ${formatCurrency(unpaidWages)}`}
                    </p>
                </div>
                <Button variant="outline" size="small" onClick={() => { setEditingLabour(null); setShowForm(true); }}>
                    <FaPlus /> Add Labour
                </Button>
            </div>

            {error && <div style={{ color: 'var(--danger)', marginBottom: '12px' }}>{error}</div>}

            {labour.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)' }}>
                    No labour/wage records yet
                </div>
            ) : (
                labour.map((l) => (
                    <div key={l.id} className="card" style={{ padding: '10px', marginBottom: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{ fontSize: '20px' }}><FaUserFriends /></span>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: '500', fontSize: '13px' }}>
                                    {l.worker_name} — {l.task_type?.replace('_', ' ')}
                                </div>
                                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                    {l.days_worked} {l.wage_type === 'monthly' ? 'month(s)' : l.wage_type === 'weekly' ? 'week(s)' : 'day(s)'} @ {formatCurrency(l.daily_wage)}/{l.wage_type === 'monthly' ? 'month' : l.wage_type === 'weekly' ? 'week' : 'day'}
                                    {l.work_date && ` • ${formatDateShort(l.work_date)}`}
                                    {' • '}
                                    <span style={{ color: l.payment_status === 'paid' ? 'var(--success)' : 'var(--warning)' }}>
                                        {l.payment_status}
                                    </span>
                                </div>
                            </div>
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', fontWeight: '600', color: 'var(--danger)' }}>
                                {formatCurrency(l.total_wage)}
                            </div>
                            <div style={{ display: 'flex', gap: '4px' }}>
                                <Button variant="outline" size="small" onClick={() => { setEditingLabour(l); setShowForm(true); }} style={{ padding: '4px 6px', fontSize: '10px', width: 'auto' }}><FaEdit /></Button>
                                <Button variant="danger" size="small" onClick={() => handleDelete(l.id)} style={{ padding: '4px 6px', fontSize: '10px', width: 'auto' }}><FaTrash /></Button>
                            </div>
                        </div>
                    </div>
                ))
            )}

            <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editingLabour ? 'Edit Labour Record' : 'Add Labour Record'}>
                <LabourForm seasonId={seasonId} labour={editingLabour} onSuccess={() => { setShowForm(false); loadLabour(); }} onCancel={() => setShowForm(false)} />
            </Modal>
        </div>
    );
};

export default LabourList;
