import React, { useState } from 'react';
import api from '../../utils/api';
import Button from '../shared/Button';
import Input from '../shared/Input';
import CaptureBar from '../shared/CaptureBar';
import { asStrings } from '../../utils/captureApi';

// What the camera / voice helper can fill in on this form
const CAPTURE_FIELDS = [
    { name: 'visit_date', label: 'Visit Date', type: 'date' },
    { name: 'diagnosis', label: 'Diagnosis', type: 'text' },
    { name: 'treatment', label: 'Treatment', type: 'text' },
    { name: 'medications', label: 'Medications', type: 'text' },
    { name: 'vet_name', label: 'Vet / Clinic Name', type: 'text' },
    { name: 'cost', label: 'Cost (KSh)', type: 'number' },
    { name: 'notes', label: 'Notes', type: 'text' }
];

const VetForm = ({ animalId, onSuccess, onCancel }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        visit_date: new Date().toISOString().split('T')[0],
        diagnosis: '',
        treatment: '',
        medications: '',
        cost: '',
        vet_name: '',
        notes: '',
    });

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.visit_date) {
            setError('Visit date is required');
            return;
        }
        setLoading(true);
        setError('');
        try {
            const data = { ...formData, cost: parseFloat(formData.cost) || 0 };
            await api.post(`/dairy/animals/${animalId}/vet`, data);
            onSuccess();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to save vet record');
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit}>
            <CaptureBar fields={CAPTURE_FIELDS} hint="a vet receipt, prescription or treatment note" onApply={(r) => setFormData((prev) => ({ ...prev, ...asStrings(r.values, []) }))} />
            {error && <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>{error}</div>}

            <Input label="Visit Date" name="visit_date" type="date" value={formData.visit_date} onChange={handleChange} required />
            <Input label="Diagnosis" name="diagnosis" value={formData.diagnosis} onChange={handleChange} placeholder="e.g. Mastitis" />
            <Input label="Treatment" name="treatment" value={formData.treatment} onChange={handleChange} />
            <Input label="Medications" name="medications" value={formData.medications} onChange={handleChange} />
            <Input label="Vet / Clinic Name" name="vet_name" value={formData.vet_name} onChange={handleChange} />
            <Input label="Cost (KSh)" name="cost" type="number" value={formData.cost} onChange={handleChange} placeholder="0.00" />
            <Input label="Notes" name="notes" value={formData.notes} onChange={handleChange} />

            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                <Button type="submit" disabled={loading}>{loading ? 'Saving...' : 'Add Vet Record'}</Button>
                <Button variant="outline" onClick={onCancel}>Cancel</Button>
            </div>
        </form>
    );
};

export default VetForm;
