import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { formatCurrency } from '../../utils/formatters';
import { FaArrowUp, FaWallet } from 'react-icons/fa';
import { GiCow } from 'react-icons/gi';
import { LIVESTOCK_SPECIES } from '../../utils/constants';
import { speciesIcon } from './speciesMeta';

const chip = (active) => ({
    padding: '6px 16px', borderRadius: '20px', cursor: 'pointer', fontSize: '12px', fontWeight: active ? '600' : '400',
    border: active ? '2px solid var(--secondary)' : '1px solid var(--border-color)',
    background: active ? 'rgba(59,130,246,0.1)' : 'transparent',
    color: active ? 'var(--secondary)' : 'var(--text-secondary)'
});

const Metric = ({ label, value, tone }) => (
    <div>
        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{label}</div>
        <div style={{ fontSize: '18px', fontWeight: '600', fontFamily: 'var(--font-mono)', color: tone ? `var(--${tone})` : undefined }}>{value}</div>
    </div>
);

const DairyProfitabilityDashboard = () => {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);
    const [period, setPeriod] = useState('month');
    const [species, setSpecies] = useState('all');
    const [error, setError] = useState('');

    useEffect(() => {
        let alive = true;
        setLoading(true);
        api.get('/dairy/profitability', { params: { period, species: species === 'all' ? undefined : species } })
            .then((res) => { if (alive) { setData(res.data); setError(''); } })
            .catch((err) => alive && setError(err.response?.data?.error || 'Failed to load profitability'))
            .finally(() => alive && setLoading(false));
        return () => { alive = false; };
    }, [period, species]);

    if (loading && !data) return <div style={{ textAlign: 'center', padding: '40px' }}><div className="spinner" style={{ margin: '0 auto' }} /></div>;
    if (error) return <div style={{ color: 'var(--danger)', textAlign: 'center', padding: '20px' }}>{error}</div>;

    const summary = data?.summary || {};
    const animals = data?.animals || [];
    const bySpecies = (data?.by_species || []).filter((s) => s.records > 0);
    const profit = summary.total_profit || 0;

    return (
        <div style={{ opacity: loading ? 0.6 : 1 }}>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
                {['week', 'month', 'quarter', 'year'].map((p) => (
                    <button key={p} onClick={() => setPeriod(p)} style={chip(period === p)}>{p.charAt(0).toUpperCase() + p.slice(1)}</button>
                ))}
            </div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
                <button onClick={() => setSpecies('all')} style={chip(species === 'all')}>All livestock</button>
                {Object.entries(LIVESTOCK_SPECIES).map(([key, m]) => (
                    <button key={key} onClick={() => setSpecies(key)} style={chip(species === key)}>{m.plural}</button>
                ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '12px', marginBottom: '16px' }}>
                <div className="card" style={{ padding: '12px', textAlign: 'center' }}>
                    <div style={{ fontSize: '20px', marginBottom: '4px', color: 'var(--secondary)' }}><GiCow /></div>
                    <div style={{ fontSize: '16px', fontWeight: '600' }}>{summary.total_head || 0}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Animals and birds</div>
                </div>
                <div className="card" style={{ padding: '12px', textAlign: 'center' }}>
                    <div style={{ fontSize: '20px', marginBottom: '4px', color: 'var(--success)' }}><FaArrowUp /></div>
                    <div style={{ fontSize: '15px', fontWeight: '600', fontFamily: 'var(--font-mono)' }}>{formatCurrency(summary.total_revenue || 0)}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Revenue</div>
                </div>
                <div className="card" style={{ padding: '12px', textAlign: 'center' }}>
                    <div style={{ fontSize: '20px', marginBottom: '4px', color: profit >= 0 ? 'var(--success)' : 'var(--danger)' }}><FaWallet /></div>
                    <div style={{ fontSize: '15px', fontWeight: '600', fontFamily: 'var(--font-mono)' }}>{formatCurrency(profit)}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Profit</div>
                </div>
            </div>

            <div className="card" style={{ marginBottom: '16px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: '12px' }}>
                    <Metric label="Milk produced" value={`${(summary.total_milk_produced || 0).toFixed(1)} L`} />
                    <Metric label="Eggs collected" value={(summary.total_eggs || 0).toLocaleString()} />
                    <Metric label="Total costs" value={formatCurrency(summary.total_costs || 0)} />
                    <Metric label="Profit margin" value={`${(summary.profit_margin || 0).toFixed(1)}%`} tone={(summary.profit_margin || 0) >= 0 ? 'success' : 'danger'} />
                    <Metric label="Deaths in period" value={summary.total_deaths || 0} tone={summary.total_deaths ? 'danger' : undefined} />
                    {summary.unallocated_revenue > 0 && <Metric label="Sales not linked to an animal" value={formatCurrency(summary.unallocated_revenue)} />}
                </div>
            </div>

            {species === 'all' && bySpecies.length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                    <h4 style={{ fontSize: '14px', marginBottom: '12px' }}>By species</h4>
                    {bySpecies.map((s) => {
                        const Icon = speciesIcon(s.species);
                        return (
                            <div key={s.species} className="card" style={{ padding: '10px', marginBottom: '6px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <span style={{ fontSize: '22px' }}><Icon /></span>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontWeight: 500, fontSize: '13px' }}>{LIVESTOCK_SPECIES[s.species].plural}</div>
                                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{s.head} active{s.species === 'poultry' ? ' birds' : ''}</div>
                                    </div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textAlign: 'right' }}>
                                        <div>Revenue: {formatCurrency(s.revenue)}</div>
                                        <div>Cost: {formatCurrency(s.costs)}</div>
                                        <div style={{ fontWeight: 600, color: s.profit >= 0 ? 'var(--success)' : 'var(--danger)' }}>Profit: {formatCurrency(s.profit)}</div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {animals.length > 0 && (
                <div>
                    <h4 style={{ fontSize: '14px', marginBottom: '12px' }}>{species === 'poultry' ? 'Per flock' : 'Per animal'}</h4>
                    {animals.slice(0, 20).map((animal) => {
                        const Icon = speciesIcon(animal.species);
                        return (
                            <div key={animal.id} className="card" style={{ padding: '10px', marginBottom: '6px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <span style={{ fontSize: '20px' }}><Icon /></span>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ fontWeight: '500', fontSize: '13px' }}>{animal.name || animal.tag_id}</div>
                                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                            {animal.breed} • {animal.status}{animal.species === 'poultry' ? ` • ${animal.quantity} birds` : ''}
                                            {animal.total_eggs > 0 && ` • ${animal.total_eggs} eggs`}
                                            {animal.total_milk > 0 && ` • ${animal.total_milk.toFixed(1)} L`}
                                        </div>
                                    </div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textAlign: 'right' }}>
                                        <div>Revenue: {formatCurrency(animal.revenue || 0)}</div>
                                        <div>Cost: {formatCurrency(animal.total_cost || 0)}</div>
                                        <div style={{ fontWeight: '600', color: (animal.profit || 0) >= 0 ? 'var(--success)' : 'var(--danger)' }}>Profit: {formatCurrency(animal.profit || 0)}</div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
            <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '12px' }}>
                Milk sales are shared across milking animals in proportion to the milk each one produced. Egg, bird and other sales count toward the animal or flock they were linked to.
            </p>
        </div>
    );
};

export default DairyProfitabilityDashboard;
