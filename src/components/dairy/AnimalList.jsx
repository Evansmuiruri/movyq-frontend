import React, { useState, useEffect, useCallback } from 'react';
import api from '../../utils/api';
import { FaPlus, FaEdit, FaTrash, FaChartLine, FaCoins } from 'react-icons/fa';
import { LIVESTOCK_SPECIES, LIVESTOCK_PURPOSE_LABELS } from '../../utils/constants';
import Button from '../shared/Button';
import Modal from '../shared/Modal';
import AnimalForm from './AnimalForm';
import MilkProductionList from './MilkProductionList';
import EggProductionList from './EggProductionList';
import LivestockEventsList from './LivestockEventsList';
import LivestockSalesPanel from './LivestockSalesPanel';
import DairyProfitabilityDashboard from './DairyProfitabilityDashboard';
import CostsPanel from './CostsPanel';
import { speciesIcon, isMilker, isLayer } from './speciesMeta';

const small = { padding: '4px 8px', fontSize: '11px', width: 'auto' };

const statusColor = (status) => ({
    active: 'var(--success)', sold: 'var(--warning)', deceased: 'var(--danger)', culled: 'var(--danger)'
}[status] || 'var(--text-secondary)');

const AnimalList = () => {
    const [animals, setAnimals] = useState([]);
    const [overview, setOverview] = useState(null);
    const [filter, setFilter] = useState('all');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [selected, setSelected] = useState(null);
    const [panel, setPanel] = useState(null); // milk | eggs | events | costs | profit | sales

    const load = useCallback(async () => {
        try {
            const [list, ov] = await Promise.all([api.get('/dairy/animals'), api.get('/dairy/overview')]);
            setAnimals(list.data.animals || []);
            setOverview(ov.data);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load livestock');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this animal or flock? All its records will be deleted.')) return;
        try {
            await api.delete(`/dairy/animals/${id}`);
            load();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to delete');
        }
    };

    const open = (animal, which) => { setSelected(animal); setPanel(which); };
    const closePanel = () => { setPanel(null); load(); };

    const shown = filter === 'all' ? animals : animals.filter((a) => a.species === filter);
    const headBySpecies = Object.fromEntries((overview?.by_species || []).map((s) => [s.species, s.head]));
    const label = selected?.name || selected?.tag_id;

    if (loading && animals.length === 0) {
        return <div style={{ textAlign: 'center', padding: '40px' }}><div className="spinner" style={{ margin: '0 auto' }} /></div>;
    }

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '8px', flexWrap: 'wrap' }}>
                <h2 style={{ fontSize: '18px' }}>My Livestock</h2>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <Button variant="outline" onClick={() => setPanel('sales')} style={{ width: 'auto' }}><FaCoins /> Sales</Button>
                    <Button variant="outline" onClick={() => setPanel('profit')} style={{ width: 'auto' }}><FaChartLine /> Profit</Button>
                    <Button onClick={() => { setEditing(null); setShowForm(true); }} style={{ width: 'auto' }}><FaPlus /> Add</Button>
                </div>
            </div>

            {overview && animals.length > 0 && (
                <div className="stat-grid">
                    {[
                        ['Cattle', headBySpecies.cattle || 0],
                        ['Goats', headBySpecies.goat || 0],
                        ['Birds', headBySpecies.poultry || 0],
                        ['Milk, 30 days', `${(overview.milk_30d || 0).toFixed(0)} L`],
                        ['Eggs, 30 days', (overview.eggs_30d || 0).toLocaleString()],
                        ['Deaths, 30 days', overview.mortality_30d || 0]
                    ].map(([l, v]) => (
                        <div key={l} className="card" style={{ padding: '10px', marginBottom: 0 }}>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{l}</div>
                            <div className="mono" style={{ fontSize: '16px', fontWeight: 600 }}>{v}</div>
                        </div>
                    ))}
                </div>
            )}

            <div style={{ display: 'flex', gap: '8px', margin: '12px 0', flexWrap: 'wrap' }}>
                <button className={`chip ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>All ({animals.length})</button>
                {Object.entries(LIVESTOCK_SPECIES).map(([key, m]) => (
                    <button key={key} className={`chip ${filter === key ? 'active' : ''}`} onClick={() => setFilter(key)}>
                        {m.plural} ({animals.filter((a) => a.species === key).length})
                    </button>
                ))}
            </div>

            {error && (
                <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>{error}</div>
            )}

            {animals.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
                    <p style={{ fontSize: '48px', marginBottom: '8px' }}>🐄</p>
                    <h3 style={{ fontSize: '16px' }}>No livestock yet</h3>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Add cattle, goats or a poultry flock to start tracking</p>
                    <Button onClick={() => { setEditing(null); setShowForm(true); }} style={{ marginTop: '16px' }}><FaPlus /> Add livestock</Button>
                </div>
            ) : shown.length === 0 ? (
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', padding: '12px' }}>Nothing in this group yet.</p>
            ) : shown.map((animal) => {
                const Icon = speciesIcon(animal.species);
                const flock = !!animal.is_flock;
                return (
                    <div key={animal.id} className="card">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{ fontSize: '32px' }}><Icon /></div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                    <h3 style={{ fontSize: '16px', fontWeight: '600' }}>{animal.name || animal.tag_id}</h3>
                                    <span className="badge" style={{ background: statusColor(animal.status) }}>{animal.status}</span>
                                    {flock && <span className="badge" style={{ background: 'var(--secondary)' }}>{animal.quantity} birds</span>}
                                </div>
                                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                                    {LIVESTOCK_SPECIES[animal.species]?.idLabel || 'Tag'}: {animal.tag_id} • {animal.breed} • {LIVESTOCK_PURPOSE_LABELS[animal.purpose] || animal.purpose}
                                    {animal.birth_date && ` • ${flock ? 'Hatched' : 'Born'}: ${new Date(animal.birth_date).toLocaleDateString()}`}
                                </p>
                                {isMilker(animal) && animal.stats && (
                                    <p style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                        Avg yield: {animal.stats.avg_daily_yield.toFixed(1)} L/day • Milk (30d): {animal.stats.total_milk_30d.toFixed(1)} L
                                    </p>
                                )}
                                {isLayer(animal) && animal.stats && (
                                    <p style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                        Avg: {animal.stats.avg_daily_eggs.toFixed(0)} eggs/day • Eggs (30d): {animal.stats.eggs_30d.toLocaleString()}
                                        {animal.quantity > 0 && animal.stats.avg_daily_eggs > 0 && ` • Lay rate: ${((animal.stats.avg_daily_eggs / animal.quantity) * 100).toFixed(0)}%`}
                                    </p>
                                )}
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '10px' }}>
                            {isMilker(animal) && <Button variant="outline" size="small" onClick={() => open(animal, 'milk')} style={small}>Milk</Button>}
                            {animal.species === 'poultry' && <Button variant="outline" size="small" onClick={() => open(animal, 'eggs')} style={small}>Eggs</Button>}
                            <Button variant="outline" size="small" onClick={() => open(animal, 'events')} style={small}>{flock ? 'Mortality & health' : 'Records'}</Button>
                            <Button variant="outline" size="small" onClick={() => open(animal, 'costs')} style={small}>Costs</Button>
                            <Button variant="outline" size="small" onClick={() => { setEditing(animal); setShowForm(true); }} style={small}><FaEdit /></Button>
                            <Button variant="danger" size="small" onClick={() => handleDelete(animal.id)} style={small}><FaTrash /></Button>
                        </div>
                    </div>
                );
            })}

            <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editing ? 'Edit livestock' : 'Add livestock'}>
                <AnimalForm animal={editing} onSuccess={() => { setShowForm(false); load(); }} onCancel={() => setShowForm(false)} />
            </Modal>

            <Modal isOpen={panel === 'milk'} onClose={closePanel} title={`${label} - Milk Records`} size="large">
                {selected && panel === 'milk' && <MilkProductionList animalId={selected.id} onClose={closePanel} />}
            </Modal>

            <Modal isOpen={panel === 'eggs'} onClose={closePanel} title={`${label} - Egg Records`} size="large">
                {selected && panel === 'eggs' && <EggProductionList animal={selected} />}
            </Modal>

            <Modal isOpen={panel === 'events'} onClose={closePanel} title={`${label} - ${selected?.is_flock ? 'Mortality & Health' : 'Records'}`} size="large">
                {selected && panel === 'events' && <LivestockEventsList animal={selected} />}
            </Modal>

            <Modal isOpen={panel === 'costs'} onClose={closePanel} title={`${label} - Feed, Health & Parasite Costs`} size="large">
                {selected && panel === 'costs' && <CostsPanel animalId={selected.id} species={selected.species} />}
            </Modal>

            <Modal isOpen={panel === 'sales'} onClose={closePanel} title="Livestock Sales" size="large">
                {panel === 'sales' && <LivestockSalesPanel animals={animals} onChanged={load} />}
            </Modal>

            <Modal isOpen={panel === 'profit'} onClose={closePanel} title="Livestock Profitability" size="large">
                {panel === 'profit' && <DairyProfitabilityDashboard />}
            </Modal>
        </div>
    );
};

export default AnimalList;
