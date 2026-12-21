import React, { useState, useEffect, useCallback } from 'react';
import { FaPlus, FaTrash } from 'react-icons/fa';
import api from '../../utils/api';
import Button from '../shared/Button';
import Modal from '../shared/Modal';
import FieldsForm from '../shared/FieldsForm';
import { localDateStr } from '../business/pos/bizApi';
import { birthEventLabel } from './speciesMeta';

// Health and life events: mortality, births, weights, breeding, vaccinations
const LivestockEventsList = ({ animal, onChanged }) => {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const flock = !!animal.is_flock;

    const typeLabels = {
        mortality: flock ? 'Birds died' : 'Death',
        birth: birthEventLabel(animal.species),
        weight: 'Weight',
        breeding: 'Breeding / service',
        vaccination: 'Vaccination',
        other: 'Other'
    };

    const load = useCallback(async () => {
        try {
            const res = await api.get(`/dairy/animals/${animal.id}/events`);
            setEvents(res.data.events || []);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load records');
        } finally {
            setLoading(false);
        }
    }, [animal.id]);

    useEffect(() => { load(); }, [load]);

    const remove = async (id) => {
        if (!window.confirm('Delete this record? A recorded death will be reversed.')) return;
        try { await api.delete(`/dairy/events/${id}`); await load(); onChanged && onChanged(); } catch (err) { setError(err.response?.data?.error || 'Failed to delete'); }
    };

    const describe = (e) => {
        if (e.event_type === 'mortality' && flock) return `${e.quantity} birds`;
        if (e.event_type === 'weight' && e.quantity != null) return `${e.quantity} kg`;
        if (e.event_type === 'birth' && e.quantity != null) return `${e.quantity} born`;
        return '';
    };

    if (loading) return <div style={{ textAlign: 'center', padding: '24px' }}><div className="spinner" style={{ margin: '0 auto' }} /></div>;

    return (
        <div>
            {error && <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '12px', fontSize: '13px' }}>{error}</div>}
            <Button onClick={() => setShowForm(true)} style={{ marginBottom: '12px' }}><FaPlus /> Add record</Button>

            {events.length === 0 ? (
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                    {flock ? 'Record mortality, vaccinations and weights here.' : 'Record births, weights, breeding and deaths here.'}
                </p>
            ) : events.map((e) => (
                <div key={e.id} className="card" style={{ padding: '10px 12px' }}>
                    <div className="list-row">
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '13px', fontWeight: 600 }}>{typeLabels[e.event_type] || e.event_type}{describe(e) ? ` • ${describe(e)}` : ''}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{e.event_date}{e.notes ? ` • ${e.notes}` : ''}</div>
                        </div>
                        <button className="chip" onClick={() => remove(e.id)} aria-label="Delete"><FaTrash /></button>
                    </div>
                </div>
            ))}

            <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Add record" size="small">
                <FieldsForm
                    capture={{ hint: 'a farm record note about births, deaths, vaccinations or weights' }}
                    fields={[
                        { name: 'event_type', label: 'Type', type: 'select', default: flock ? 'mortality' : 'birth', options: Object.entries(typeLabels).map(([value, label]) => ({ value, label })) },
                        { name: 'event_date', label: 'Date', type: 'date', required: true, default: localDateStr() },
                        { name: 'quantity', label: 'Number / kg (birds lost, number born, or weight)', type: 'number' },
                        { name: 'notes', label: 'Notes', placeholder: flock ? 'e.g., Newcastle vaccine, heat stress' : 'e.g., sire, vaccine name' }
                    ]}
                    submitLabel="Save"
                    onCancel={() => setShowForm(false)}
                    onSubmit={async (v) => {
                        await api.post(`/dairy/animals/${animal.id}/events`, v);
                        setShowForm(false);
                        await load();
                        onChanged && onChanged();
                    }}
                />
            </Modal>
        </div>
    );
};

export default LivestockEventsList;
