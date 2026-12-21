import React, { useState, useEffect, useCallback } from 'react';
import { FaPlus, FaTrash } from 'react-icons/fa';
import api from '../../utils/api';
import Button from '../shared/Button';
import Modal from '../shared/Modal';
import FieldsForm from '../shared/FieldsForm';
import { localDateStr } from '../business/pos/bizApi';

const EggProductionList = ({ animal }) => {
    const [records, setRecords] = useState([]);
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);

    const load = useCallback(async () => {
        try {
            const res = await api.get(`/dairy/animals/${animal.id}/eggs`);
            setRecords(res.data.records || []);
            setSummary(res.data.summary);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load egg records');
        } finally {
            setLoading(false);
        }
    }, [animal.id]);

    useEffect(() => { load(); }, [load]);

    const remove = async (id) => {
        if (!window.confirm('Delete this record?')) return;
        try { await api.delete(`/dairy/eggs/${id}`); load(); } catch (err) { setError(err.response?.data?.error || 'Failed to delete'); }
    };

    if (loading) return <div style={{ textAlign: 'center', padding: '24px' }}><div className="spinner" style={{ margin: '0 auto' }} /></div>;

    return (
        <div>
            {error && <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '12px', fontSize: '13px' }}>{error}</div>}

            {summary && records.length > 0 && (
                <div className="stat-grid">
                    {[
                        ['Collected', summary.total_collected],
                        ['Broken', summary.total_broken],
                        ['Avg per day', summary.avg_per_day.toFixed(0)],
                        ['Lay rate', `${summary.lay_rate.toFixed(0)}%`]
                    ].map(([label, value]) => (
                        <div key={label} className="card" style={{ padding: '12px', marginBottom: 0 }}>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{label}</div>
                            <div className="mono" style={{ fontSize: '16px', fontWeight: 600 }}>{value}</div>
                        </div>
                    ))}
                </div>
            )}

            <Button onClick={() => setShowForm(true)} style={{ marginBottom: '12px' }}><FaPlus /> Record eggs</Button>

            {records.length === 0 ? (
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>No egg records yet for {animal.name || animal.tag_id}.</p>
            ) : (
                <div className="table-scroll">
                    <table>
                        <thead><tr><th>Date</th><th className="num">Collected</th><th className="num">Broken</th><th className="num">Good</th><th /></tr></thead>
                        <tbody>
                            {records.map((r) => (
                                <tr key={r.id}>
                                    <td>{r.date}</td>
                                    <td className="num">{r.eggs_collected}</td>
                                    <td className="num">{r.broken}</td>
                                    <td className="num">{r.eggs_collected - (r.broken || 0)}</td>
                                    <td><button className="chip" onClick={() => remove(r.id)} aria-label="Delete"><FaTrash /></button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Record eggs" size="small">
                <FieldsForm
                    capture={{ hint: 'an egg collection record book page' }}
                    fields={[
                        { name: 'date', label: 'Date', type: 'date', required: true, default: localDateStr() },
                        { name: 'eggs_collected', label: 'Eggs collected', type: 'number', step: 1, required: true, half: true },
                        { name: 'broken', label: 'Broken / cracked', type: 'number', step: 1, half: true },
                        { name: 'notes', label: 'Notes' }
                    ]}
                    submitLabel="Save"
                    onCancel={() => setShowForm(false)}
                    onSubmit={async (v) => {
                        await api.post(`/dairy/animals/${animal.id}/eggs`, v);
                        setShowForm(false);
                        load();
                    }}
                />
            </Modal>
        </div>
    );
};

export default EggProductionList;
