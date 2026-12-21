import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { formatCurrency, formatDateShort } from '../../utils/formatters';
import { FaPlus, FaTrash } from 'react-icons/fa';
import Button from '../shared/Button';
import Modal from '../shared/Modal';
import VetForm from './VetForm';

const VetList = ({ animalId }) => {
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);

    useEffect(() => { loadRecords(); }, [animalId]);

    const loadRecords = async () => {
        setLoading(true);
        try {
            const response = await api.get(`/dairy/animals/${animalId}/vet`);
            setRecords(response.data.vet_records || []);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load vet records');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this record?')) return;
        try {
            await api.delete(`/dairy/vet/${id}`);
            loadRecords();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to delete record');
        }
    };

    const total = records.reduce((sum, r) => sum + (r.cost || 0), 0);

    if (loading && records.length === 0) {
        return <div style={{ textAlign: 'center', padding: '20px' }}><div className="spinner" /></div>;
    }

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Total: {formatCurrency(total)}</p>
                <Button variant="outline" size="small" onClick={() => setShowForm(true)}>
                    <FaPlus /> Add Record
                </Button>
            </div>

            {error && <div style={{ color: 'var(--danger)', marginBottom: '12px' }}>{error}</div>}

            {records.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '16px', color: 'var(--text-secondary)', fontSize: '13px' }}>No veterinary records yet</div>
            ) : (
                records.map((r) => (
                    <div key={r.id} className="card" style={{ padding: '10px', marginBottom: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: '500', fontSize: '13px' }}>{r.diagnosis || r.treatment || 'Vet visit'}</div>
                                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                    {r.vet_name && `${r.vet_name} • `}{formatDateShort(r.visit_date)}
                                </div>
                            </div>
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: '600', color: 'var(--danger)' }}>{formatCurrency(r.cost)}</div>
                            <Button variant="danger" size="small" onClick={() => handleDelete(r.id)} style={{ padding: '4px 6px', fontSize: '10px', width: 'auto' }}><FaTrash /></Button>
                        </div>
                    </div>
                ))
            )}

            <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Add Vet Record">
                <VetForm animalId={animalId} onSuccess={() => { setShowForm(false); loadRecords(); }} onCancel={() => setShowForm(false)} />
            </Modal>
        </div>
    );
};

export default VetList;
