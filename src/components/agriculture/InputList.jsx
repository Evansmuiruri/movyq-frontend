import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { formatCurrency, formatDateShort } from '../../utils/formatters';
import { FaPlus, FaEdit, FaTrash } from 'react-icons/fa';
import Button from '../shared/Button';
import Modal from '../shared/Modal';
import InputForm from './InputForm';

const InputList = ({ seasonId, onClose }) => {
    const [inputs, setInputs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingInput, setEditingInput] = useState(null);

    useEffect(() => {
        loadInputs();
    }, [seasonId]);

    const loadInputs = async () => {
        setLoading(true);
        try {
            const response = await api.get(`/agriculture/seasons/${seasonId}/inputs`);
            setInputs(response.data.inputs || []);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load inputs');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this input?')) return;
        try {
            await api.delete(`/agriculture/inputs/${id}`);
            loadInputs();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to delete input');
        }
    };

    const getInputTypeEmoji = (type) => {
        const map = {
            seed: '🌱',
            fertilizer: '🧪',
            pesticide: '🧴',
            herbicide: '🌿',
            labour: '👨‍🌾',
            machinery: '🚜',
            transport: '🚛',
            storage: '🏠',
            irrigation: '💧',
            veterinary: '🏥',
            other: '📦'
        };
        return map[type] || '📦';
    };

    const totalCost = inputs.reduce((sum, i) => sum + (i.total_cost || 0), 0);

    if (loading && inputs.length === 0) {
        return <div style={{ textAlign: 'center', padding: '20px' }}><div className="spinner" /></div>;
    }

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div>
                    <h3 style={{ fontSize: '14px' }}>Inputs ({inputs.length})</h3>
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Total: {formatCurrency(totalCost)}</p>
                </div>
                <Button variant="outline" size="small" onClick={() => { setEditingInput(null); setShowForm(true); }}>
                    <FaPlus /> Add Input
                </Button>
            </div>

            {error && <div style={{ color: 'var(--danger)', marginBottom: '12px' }}>{error}</div>}

            {inputs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)' }}>
                    No inputs recorded yet
                </div>
            ) : (
                inputs.map((input) => (
                    <div key={input.id} className="card" style={{ padding: '10px', marginBottom: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{ fontSize: '20px' }}>{getInputTypeEmoji(input.input_type)}</span>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: '500', fontSize: '13px' }}>
                                    {input.input_type?.charAt(0).toUpperCase() + input.input_type?.slice(1) || 'Input'}
                                    {input.description && ` - ${input.description}`}
                                </div>
                                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                    {input.quantity && `${input.quantity} ${input.unit || ''}`}
                                    {input.supplier && ` • ${input.supplier}`}
                                    {input.purchase_date && ` • ${formatDateShort(input.purchase_date)}`}
                                </div>
                            </div>
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', fontWeight: '600', color: 'var(--danger)' }}>
                                {formatCurrency(input.total_cost)}
                            </div>
                            <div style={{ display: 'flex', gap: '4px' }}>
                                <Button variant="outline" size="small" onClick={() => { setEditingInput(input); setShowForm(true); }} style={{ padding: '4px 6px', fontSize: '10px', width: 'auto' }}><FaEdit /></Button>
                                <Button variant="danger" size="small" onClick={() => handleDelete(input.id)} style={{ padding: '4px 6px', fontSize: '10px', width: 'auto' }}><FaTrash /></Button>
                            </div>
                        </div>
                    </div>
                ))
            )}

            <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editingInput ? 'Edit Input' : 'Add Input'}>
                <InputForm seasonId={seasonId} input={editingInput} onSuccess={() => { setShowForm(false); loadInputs(); }} onCancel={() => setShowForm(false)} />
            </Modal>
        </div>
    );
};

export default InputList;
