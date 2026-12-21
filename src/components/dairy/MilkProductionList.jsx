import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { formatCurrency } from '../../utils/formatters';
import { FaPlus, FaEdit, FaTrash } from 'react-icons/fa';
import Button from '../shared/Button';
import Modal from '../shared/Modal';
import MilkProductionForm from './MilkProductionForm';

const MilkProductionList = ({ animalId, onClose }) => {
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingRecord, setEditingRecord] = useState(null);
    const [summary, setSummary] = useState(null);

    useEffect(() => {
        loadRecords();
        loadSummary();
    }, [animalId]);

    const loadRecords = async () => {
        setLoading(true);
        try {
            const response = await api.get(`/dairy/animals/${animalId}/milk`);
            setRecords(response.data.records || []);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load records');
        } finally {
            setLoading(false);
        }
    };

    const loadSummary = async () => {
        try {
            const response = await api.get('/dairy/milk/summary');
            const animalSummary = response.data.animals?.find(a => a.id === animalId);
            if (animalSummary) {
                setSummary(animalSummary.stats);
            }
        } catch (err) {
            console.error('Failed to load summary:', err);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this record?')) return;
        try {
            await api.delete(`/dairy/milk/${id}`);
            loadRecords();
            loadSummary();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to delete record');
        }
    };

    if (loading && records.length === 0) {
        return <div style={{ textAlign: 'center', padding: '20px' }}><div className="spinner" /></div>;
    }

    return (
        <div>
            {summary && (
                <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
                    <div className="card" style={{ flex: 1, padding: '10px', textAlign: 'center' }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Days Recorded</div>
                        <div style={{ fontSize: '18px', fontWeight: '600' }}>{summary.days_recorded || 0}</div>
                    </div>
                    <div className="card" style={{ flex: 1, padding: '10px', textAlign: 'center' }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Total Milk</div>
                        <div style={{ fontSize: '18px', fontWeight: '600' }}>{summary.total_milk?.toFixed(1) || 0} L</div>
                    </div>
                    <div className="card" style={{ flex: 1, padding: '10px', textAlign: 'center' }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Avg Daily</div>
                        <div style={{ fontSize: '18px', fontWeight: '600' }}>{summary.avg_daily_yield?.toFixed(1) || 0} L</div>
                    </div>
                </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h3 style={{ fontSize: '14px' }}>Records ({records.length})</h3>
                <Button variant="outline" size="small" onClick={() => { setEditingRecord(null); setShowForm(true); }}>
                    <FaPlus /> Add Record
                </Button>
            </div>

            {error && <div style={{ color: 'var(--danger)', marginBottom: '12px' }}>{error}</div>}

            {records.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)' }}>
                    No milk records yet
                </div>
            ) : (
                records.slice(0, 30).map((record) => (
                    <div key={record.id} className="card" style={{ padding: '10px', marginBottom: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{ fontSize: '20px' }}>🥛</span>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: '500', fontSize: '13px' }}>
                                    {new Date(record.date).toLocaleDateString()}
                                </div>
                                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                    AM: {record.morning_yield || 0}L • PM: {record.evening_yield || 0}L
                                    {record.fat_content && ` • Fat: ${record.fat_content}%`}
                                </div>
                            </div>
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', fontWeight: '600', color: 'var(--secondary)' }}>
                                {record.total_yield?.toFixed(1) || 0} L
                            </div>
                            <div style={{ display: 'flex', gap: '4px' }}>
                                <Button variant="outline" size="small" onClick={() => { setEditingRecord(record); setShowForm(true); }} style={{ padding: '4px 6px', fontSize: '10px', width: 'auto' }}><FaEdit /></Button>
                                <Button variant="danger" size="small" onClick={() => handleDelete(record.id)} style={{ padding: '4px 6px', fontSize: '10px', width: 'auto' }}><FaTrash /></Button>
                            </div>
                        </div>
                    </div>
                ))
            )}

            <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editingRecord ? 'Edit Milk Record' : 'Add Milk Record'}>
                <MilkProductionForm animalId={animalId} record={editingRecord} onSuccess={() => { setShowForm(false); loadRecords(); loadSummary(); }} onCancel={() => setShowForm(false)} />
            </Modal>
        </div>
    );
};

export default MilkProductionList;