import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { formatCurrency, formatDateShort } from '../../utils/formatters';
import { FaPlus, FaTrash } from 'react-icons/fa';
import Button from '../shared/Button';
import Modal from '../shared/Modal';
import AcaricideForm from './AcaricideForm';

const AcaricideList = ({ animalId }) => {
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);

    useEffect(() => { loadRecords(); }, [animalId]);

    const loadRecords = async () => {
        setLoading(true);
        try {
            const response = await api.get(`/dairy/animals/${animalId}/acaricides`);
            setRecords(response.data.acaricide_records || []);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load acaricide records');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this record?')) return;
        try {
            await api.delete(`/dairy/acaricides/${id}`);
            loadRecords();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to delete record');
        }
    };

    const total = records.reduce((sum, r) => sum + (r.total_cost || 0), 0);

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
                <div style={{ textAlign: 'center', padding: '16px', color: 'var(--text-secondary)', fontSize: '13px' }}>No acaricide (tick control) records yet</div>
            ) : (
                records.map((r) => (
                    <div key={r.id} className="card" style={{ padding: '10px', marginBottom: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: '500', fontSize: '13px' }}>{r.product_name}</div>
                                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                    {r.application_method && `${r.application_method} • `}{formatDateShort(r.application_date)}
                                </div>
                            </div>
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: '600', color: 'var(--danger)' }}>{formatCurrency(r.total_cost)}</div>
                            <Button variant="danger" size="small" onClick={() => handleDelete(r.id)} style={{ padding: '4px 6px', fontSize: '10px', width: 'auto' }}><FaTrash /></Button>
                        </div>
                    </div>
                ))
            )}

            <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Add Acaricide Record">
                <AcaricideForm animalId={animalId} onSuccess={() => { setShowForm(false); loadRecords(); }} onCancel={() => setShowForm(false)} />
            </Modal>
        </div>
    );
};

export default AcaricideList;
