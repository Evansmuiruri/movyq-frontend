import React, { useState } from 'react';
import { FaChartLine, FaMagic } from 'react-icons/fa';
import Button from '../shared/Button';
import ForecastChart from './ForecastChart';
import SpendingTrends from './SpendingTrends';
import SimulationModal from './SimulationModal';

const MODULES = [
    { value: 'personal', label: 'Personal' },
    { value: 'business', label: 'Business' },
    { value: 'agriculture', label: 'Farm' },
    { value: 'dairy', label: 'Livestock' },
];

const AnalyticsPage = () => {
    const [module, setModule] = useState('personal');
    const [period, setPeriod] = useState('month');
    const [showSimulation, setShowSimulation] = useState(false);

    return (
        <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '16px 0', borderBottom: '1px solid var(--border-color)', marginBottom: '16px' }}>
                <div className="module-icon"><FaChartLine /></div>
                <div>
                    <h1 style={{ fontSize: '18px' }}>Analytics</h1>
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Trends, forecasts & what-if simulations</p>
                </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
                {MODULES.map((m) => (
                    <button
                        key={m.value}
                        onClick={() => setModule(m.value)}
                        style={{ padding: '6px 14px', borderRadius: '20px', border: module === m.value ? '2px solid var(--secondary)' : '1px solid var(--border-color)', background: module === m.value ? 'rgba(59,130,246,0.1)' : 'transparent', color: module === m.value ? 'var(--secondary)' : 'var(--text-secondary)', cursor: 'pointer', fontSize: '12px', fontWeight: module === m.value ? '600' : '400' }}
                    >
                        {m.label}
                    </button>
                ))}
            </div>

            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                {['week', 'month', 'quarter'].map((p) => (
                    <button key={p} onClick={() => setPeriod(p)} style={{ padding: '6px 16px', borderRadius: '20px', border: period === p ? '2px solid var(--secondary)' : '1px solid var(--border-color)', background: period === p ? 'rgba(59,130,246,0.1)' : 'transparent', color: period === p ? 'var(--secondary)' : 'var(--text-secondary)', cursor: 'pointer', fontSize: '12px', fontWeight: period === p ? '600' : '400' }}>
                        {p.charAt(0).toUpperCase() + p.slice(1)}
                    </button>
                ))}
            </div>

            <ForecastChart module={module} period={period} />

            {module === 'personal' && <SpendingTrends />}

            <Button fullWidth onClick={() => setShowSimulation(true)} style={{ marginTop: '8px' }}>
                <FaMagic /> Run a "What-If" Simulation
            </Button>

            <SimulationModal isOpen={showSimulation} onClose={() => setShowSimulation(false)} />
        </div>
    );
};

export default AnalyticsPage;
