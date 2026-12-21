import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { formatCurrency, formatDateShort } from '../../utils/formatters';
import { FaPlus, FaEdit, FaTrash } from 'react-icons/fa';
import Button from '../shared/Button';
import Modal from '../shared/Modal';
import OutputForm from './OutputForm';

const OutputList = ({ seasonId, onClose }) => {
    const [outputs, setOutputs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingOutput, setEditingOutput] = useState(null);

    useEffect(() => {
        loadOutputs();
    }, [seasonId]);

    const loadOutputs = async () => {
        setLoading(true);
        try {
            const response = await api.get(`/agriculture/seasons/${seasonId}/outputs`);
            setOutputs(response.data.outputs || []);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load outputs');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this output?')) return;
        try {
            await api.delete(`/agriculture/outputs/${id}`);
            loadOutputs();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to delete output');
        }
    };

    const getOutputTypeEmoji = (type) => {
        const map = {
            harvest: '🌾',
            sale: '💰',
            byproduct: '📦'
        };
        return map[type] || '📦';
    };

    const totalValue = outputs.reduce((sum, o) => sum + (o.total_value || 0), 0);

    if (loading && outputs.length === 0) {
        return <div style={{ textAlign: 'center', padding: '20px' }}><div className="spinner" /></div>;
    }

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div>
                    <h3 style={{ fontSize: '14px' }}>Outputs ({outputs.length})</h3>
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Total Value: {formatCurrency(totalValue)}</p>
                </div>
                <Button variant="outline" size="small" onClick={() => { setEditingOutput(null); setShowForm(true); }}>
                    <FaPlus /> Add Output
                </Button>
            </div>

            {error && <div style={{ color: 'var(--danger)', marginBottom: '12px' }}>{error}</div>}

            {outputs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)' }}>
                    No outputs recorded yet
                </div>
            ) : (
                outputs.map((output) => (
                    <div key={output.id} className="card" style={{ padding: '10px', marginBottom: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{ fontSize: '20px' }}>{getOutputTypeEmoji(output.output_type)}</span>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: '500', fontSize: '13px' }}>
                                    {output.output_type?.charAt(0).toUpperCase() + output.output_type?.slice(1) || 'Output'}
                                    {output.description && ` - ${output.description}`}
                                </div>
                                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                    {output.quantity && `${output.quantity} ${output.unit || 'kg'}`}
                                    {output.buyer && ` • Buyer: ${output.buyer}`}
                                    {output.sale_date && ` • ${formatDateShort(output.sale_date)}`}
                                </div>
                            </div>
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', fontWeight: '600', color: 'var(--success)' }}>
                                {formatCurrency(output.total_value)}
                            </div>
                            <div style={{ display: 'flex', gap: '4px' }}>
                                <Button variant="outline" size="small" onClick={() => { setEditingOutput(output); setShowForm(true); }} style={{ padding: '4px 6px', fontSize: '10px', width: 'auto' }}><FaEdit /></Button>
                                <Button variant="danger" size="small" onClick={() => handleDelete(output.id)} style={{ padding: '4px 6px', fontSize: '10px', width: 'auto' }}><FaTrash /></Button>
                            </div>
                        </div>
                    </div>
                ))
            )}

            <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editingOutput ? 'Edit Output' : 'Add Output'}>
                <OutputForm seasonId={seasonId} output={editingOutput} onSuccess={() => { setShowForm(false); loadOutputs(); }} onCancel={() => setShowForm(false)} />
            </Modal>
        </div>
    );
};

export default OutputList;