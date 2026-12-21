import React, { useState } from 'react';
import api from '../../utils/api';
import FieldsForm from '../shared/FieldsForm';
import { LIVESTOCK_SPECIES, LIVESTOCK_PURPOSE_LABELS } from '../../utils/constants';
import { SPECIES_ICON } from './speciesMeta';

const AnimalForm = ({ animal, onSuccess, onCancel }) => {
    const [species, setSpecies] = useState(animal?.species || 'cattle');
    const meta = LIVESTOCK_SPECIES[species];
    const flock = species === 'poultry';

    const fields = [
        { name: 'tag_id', label: meta.idLabel, required: true, half: true, placeholder: flock ? 'e.g., LAY-A1' : 'e.g., FR001' },
        { name: 'name', label: flock ? 'Flock name' : 'Name', half: true },
        { name: 'breed', label: 'Breed', required: true, half: true, placeholder: flock ? 'e.g., Kenbro, Kuroiler, Layers' : species === 'goat' ? 'e.g., Saanen, Toggenburg' : 'e.g., Friesian, Ayrshire' },
        { name: 'purpose', label: 'Kept for', type: 'select', half: true, default: meta.purposes[0], options: meta.purposes.map((p) => ({ value: p, label: LIVESTOCK_PURPOSE_LABELS[p] })) },
        { name: 'quantity', label: 'Number of birds', type: 'number', min: 1, step: 1, required: true, default: 1, hidden: !flock, hint: 'Poultry are tracked as a flock. Deaths and sales reduce this number.' },
        {
            name: 'gender', label: 'Gender', type: 'select', half: true, default: flock ? 'mixed' : 'female',
            options: flock
                ? [{ value: 'mixed', label: 'Mixed' }, { value: 'female', label: 'Hens' }, { value: 'male', label: 'Cocks' }]
                : [{ value: 'female', label: 'Female' }, { value: 'male', label: 'Male' }]
        },
        { name: 'birth_date', label: flock ? 'Hatch date' : 'Birth date', type: 'date', half: true },
        {
            name: 'status', label: 'Status', type: 'select', half: true, default: 'active',
            options: ['active', 'sold', 'deceased', 'culled'].map((s) => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }))
        },
        { name: 'purchase_date', label: 'Purchase date', type: 'date', half: true },
        { name: 'purchase_price', label: flock ? 'Cost of the flock (KSh)' : 'Purchase price (KSh)', type: 'number', half: true },
        { name: 'notes', label: 'Notes' }
    ];

    return (
        <div>
            {!animal && (
                <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                    {Object.entries(LIVESTOCK_SPECIES).map(([key, m]) => {
                        const Icon = SPECIES_ICON[key];
                        const active = species === key;
                        return (
                            <button key={key} type="button" onClick={() => setSpecies(key)}
                                style={{
                                    flex: 1, padding: '12px 6px', borderRadius: '10px', cursor: 'pointer', fontFamily: 'var(--font-body)',
                                    border: active ? '2px solid var(--secondary)' : '1px solid var(--border-color)',
                                    background: active ? 'rgba(59,130,246,0.1)' : 'transparent',
                                    color: active ? 'var(--secondary)' : 'var(--text-secondary)'
                                }}>
                                <Icon style={{ fontSize: '28px' }} />
                                <div style={{ fontSize: '12px', marginTop: '4px', fontWeight: active ? 600 : 400 }}>{m.plural}</div>
                            </button>
                        );
                    })}
                </div>
            )}
            {animal && <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '12px' }}>Species: {meta.label}</p>}

            <FieldsForm
                key={species}
                capture={{ hint: 'an animal ear tag, purchase receipt or animal record' }}
                fields={fields}
                initial={animal ? { ...animal, purchase_price: animal.purchase_price ?? '' } : {}}
                submitLabel={animal ? 'Update' : flock ? 'Add flock' : `Add ${meta.label.toLowerCase()}`}
                onCancel={onCancel}
                onSubmit={async (v) => {
                    const body = { ...v, species };
                    if (!flock) delete body.quantity;
                    if (animal) await api.put(`/dairy/animals/${animal.id}`, body);
                    else await api.post('/dairy/animals', body);
                    onSuccess();
                }}
            />
        </div>
    );
};

export default AnimalForm;
