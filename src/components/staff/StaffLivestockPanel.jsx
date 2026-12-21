import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { LIVESTOCK_SALE_TYPES, PAYMENT_METHODS } from '../../utils/constants';
import FieldsForm from '../shared/FieldsForm';
import { errMsg, localDateStr } from '../business/pos/bizApi';
import { Loading, ErrorBanner, Empty, Chips } from '../business/pos/ui';
import MilkProductionForm from '../dairy/MilkProductionForm';
import FeedCostForm from '../dairy/FeedCostForm';
import VetForm from '../dairy/VetForm';
import AcaricideForm from '../dairy/AcaricideForm';
import { isMilker } from '../dairy/speciesMeta';
import StaffEntries from './StaffEntries';

const methodOptions = [{ value: '', label: 'Not recorded' }, ...PAYMENT_METHODS];
const saleTypes = Object.entries(LIVESTOCK_SALE_TYPES).map(([value, label]) => ({ value, label }));

/** Employee livestock screen: milk, eggs, feed, vet and acaricide costs per animal or flock, plus milk and other sales. */
const StaffLivestockPanel = () => {
    const [animals, setAnimals] = useState(null);
    const [animalId, setAnimalId] = useState('');
    const [mode, setMode] = useState('milk');
    const [saved, setSaved] = useState(false);
    const [formKey, setFormKey] = useState(0);
    const [error, setError] = useState('');

    useEffect(() => {
        api.get('/dairy/animals')
            .then((res) => {
                const list = res.data.animals || [];
                setAnimals(list);
                if (list.length) setAnimalId(String(list[0].id));
            })
            .catch((err) => { setError(errMsg(err, 'Failed to load livestock')); setAnimals([]); });
    }, []);

    if (animals === null) return <Loading label="Loading livestock..." />;

    const animal = animals.find((a) => String(a.id) === animalId) || null;
    const modes = [
        ...(animal && isMilker(animal) ? [{ value: 'milk', label: 'Milk yield' }] : []),
        ...(animal && animal.species === 'poultry' ? [{ value: 'eggs', label: 'Eggs' }] : []),
        ...(animal ? [{ value: 'feed', label: 'Feed' }, { value: 'vet', label: 'Vet' }, { value: 'acaricide', label: 'Acaricide' }] : []),
        { value: 'milk_sale', label: 'Milk sale' },
        { value: 'sale', label: 'Other sale' }
    ];
    const active = modes.some((m) => m.value === mode) ? mode : modes[0].value;
    const needsAnimal = ['milk', 'eggs', 'feed', 'vet', 'acaricide'].includes(active);

    const done = () => { setSaved(true); setFormKey((k) => k + 1); };
    const reset = () => setFormKey((k) => k + 1);
    const formProps = { key: `${active}-${animalId}-${formKey}`, animalId: Number(animalId), onSuccess: done, onCancel: reset };

    return (
        <div>
            <ErrorBanner message={error} onClose={() => setError('')} />
            {animals.length === 0 && <Empty icon="🐄" title="No livestock yet" hint="The owner needs to add animals or flocks before records can be entered. Sales can still be recorded below." />}
            {animals.length > 0 && (
                <div className="card">
                    <select className="input" style={{ appearance: 'auto' }} value={animalId} onChange={(e) => { setAnimalId(e.target.value); setSaved(false); }} aria-label="Animal or flock">
                        {animals.map((a) => <option key={a.id} value={a.id}>{a.name || a.tag_id} ({a.species}{a.is_flock ? `, ${a.quantity} birds` : ''})</option>)}
                    </select>
                </div>
            )}

            <Chips options={modes} value={active} onChange={(m) => { setMode(m); setSaved(false); }} />

            <div className="card">
                {saved && <div role="status" style={{ background: 'rgba(34,197,94,0.1)', color: 'var(--success)', padding: '10px', borderRadius: '8px', marginBottom: '12px', fontSize: '13px' }}>Saved. The owner can see it now.</div>}
                {needsAnimal && !animal && <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Choose an animal or flock first.</p>}
                {active === 'milk' && animal && <MilkProductionForm {...formProps} />}
                {active === 'feed' && animal && <FeedCostForm {...formProps} />}
                {active === 'vet' && animal && <VetForm {...formProps} />}
                {active === 'acaricide' && animal && <AcaricideForm {...formProps} />}
                {active === 'eggs' && animal && (
                    <FieldsForm
                        key={formProps.key}
                        capture={{ hint: 'an egg collection record book page' }}
                        fields={[
                            { name: 'date', label: 'Date', type: 'date', required: true, default: localDateStr() },
                            { name: 'eggs_collected', label: 'Eggs collected', type: 'number', required: true, half: true, step: 1 },
                            { name: 'broken', label: 'Broken', type: 'number', half: true, step: 1 },
                            { name: 'notes', label: 'Notes' }
                        ]}
                        submitLabel="Save eggs"
                        onCancel={reset}
                        onSubmit={async (v) => { await api.post(`/dairy/animals/${animal.id}/eggs`, v); done(); }}
                    />
                )}
                {active === 'milk_sale' && (
                    <FieldsForm
                        key={formProps.key}
                        capture={{ hint: 'a milk sales receipt, delivery note or milk record book page' }}
                        fields={[
                            { name: 'sale_date', label: 'Date', type: 'date', required: true, default: localDateStr() },
                            { name: 'quantity_liters', label: 'Litres sold', type: 'number', required: true, half: true },
                            { name: 'price_per_liter', label: 'Price per litre (KSh)', type: 'number', required: true, half: true },
                            { name: 'buyer_name', label: 'Buyer', half: true },
                            { name: 'buyer_phone', label: 'Buyer phone', type: 'tel', half: true },
                            { name: 'payment_method', label: 'Payment', type: 'select', options: methodOptions },
                            { name: 'notes', label: 'Notes' }
                        ]}
                        submitLabel="Save sale"
                        onCancel={reset}
                        onSubmit={async (v) => { await api.post('/dairy/milk-sales', v); done(); }}
                    />
                )}
                {active === 'sale' && (
                    <FieldsForm
                        key={formProps.key}
                        capture={{ hint: 'a receipt or note for eggs, animals, birds, meat or manure sold' }}
                        fields={[
                            { name: 'product_type', label: 'What was sold', type: 'select', default: 'eggs', options: saleTypes },
                            { name: 'sale_date', label: 'Date', type: 'date', required: true, default: localDateStr() },
                            { name: 'quantity', label: 'Quantity', type: 'number', required: true, half: true },
                            { name: 'unit', label: 'Unit', placeholder: 'eggs, trays, birds, kg', half: true },
                            { name: 'unit_price', label: 'Price per unit (KSh)', type: 'number', required: true },
                            { name: 'buyer_name', label: 'Buyer', half: true },
                            { name: 'payment_method', label: 'Payment', type: 'select', options: methodOptions, half: true },
                            { name: 'notes', label: 'Notes' }
                        ]}
                        submitLabel="Save sale"
                        onCancel={reset}
                        onSubmit={async (v) => { await api.post('/dairy/livestock-sales', v); done(); }}
                    />
                )}
                {(active === 'sale') && <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '8px' }}>Selling animals or birds does not change the stock list. The owner updates that.</p>}
            </div>
            <StaffEntries module="livestock" refreshKey={formKey} />
        </div>
    );
};

export default StaffLivestockPanel;
