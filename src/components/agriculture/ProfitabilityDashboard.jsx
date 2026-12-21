import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { formatCurrency } from '../../utils/formatters';
import { FaChartLine, FaArrowUp, FaArrowDown, FaWallet } from 'react-icons/fa';

const ProfitabilityDashboard = ({ farmId, onClose }) => {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);
    const [selectedSeason, setSelectedSeason] = useState(null);
    const [seasons, setSeasons] = useState([]);
    const [error, setError] = useState('');

    useEffect(() => {
        loadSeasons();
    }, [farmId]);

    const loadSeasons = async () => {
        try {
            const response = await api.get(`/agriculture/farms/${farmId}/seasons`);
            setSeasons(response.data.seasons || []);
            if (response.data.seasons && response.data.seasons.length > 0) {
                setSelectedSeason(response.data.seasons[0]);
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load seasons');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (selectedSeason) {
            loadProfitability();
        }
    }, [selectedSeason]);

    const loadProfitability = async () => {
        if (!selectedSeason) return;
        setLoading(true);
        try {
            const response = await api.get(`/agriculture/seasons/${selectedSeason.id}/profitability`);
            setData(response.data.profitability);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load profitability');
        } finally {
            setLoading(false);
        }
    };

    if (loading && !data) {
        return <div style={{ textAlign: 'center', padding: '40px' }}><div className="spinner" /></div>;
    }

    if (error) {
        return <div style={{ color: 'var(--danger)', textAlign: 'center', padding: '20px' }}>{error}</div>;
    }

    if (!data) {
        return (
            <div style={{ textAlign: 'center', padding: '40px' }}>
                <p style={{ fontSize: '48px', marginBottom: '8px' }}>📊</p>
                <h3>No profitability data</h3>
                <p style={{ color: 'var(--text-secondary)' }}>Add inputs and outputs to see profitability</p>
            </div>
        );
    }

    const summary = data.summary || {};
    const season = data.season || {};

    return (
        <div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
                {seasons.map((s) => (
                    <button
                        key={s.id}
                        onClick={() => setSelectedSeason(s)}
                        style={{
                            padding: '6px 14px',
                            borderRadius: '20px',
                            border: selectedSeason?.id === s.id ? '2px solid var(--secondary)' : '1px solid var(--border-color)',
                            background: selectedSeason?.id === s.id ? 'rgba(59,130,246,0.1)' : 'transparent',
                            color: selectedSeason?.id === s.id ? 'var(--secondary)' : 'var(--text-secondary)',
                            cursor: 'pointer',
                            fontSize: '12px'
                        }}
                    >
                        {s.name}
                    </button>
                ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '12px', marginBottom: '16px' }}>
                <div className="card" style={{ padding: '12px', textAlign: 'center' }}>
                    <div style={{ fontSize: '20px', marginBottom: '4px', color: 'var(--danger)' }}><FaArrowDown /></div>
                    <div style={{ fontSize: '16px', fontWeight: '600', fontFamily: 'var(--font-mono)' }}>{formatCurrency(summary.total_cost || 0)}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Total Costs</div>
                </div>
                <div className="card" style={{ padding: '12px', textAlign: 'center' }}>
                    <div style={{ fontSize: '20px', marginBottom: '4px', color: 'var(--success)' }}><FaArrowUp /></div>
                    <div style={{ fontSize: '16px', fontWeight: '600', fontFamily: 'var(--font-mono)' }}>{formatCurrency(summary.total_revenue || 0)}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Total Revenue</div>
                </div>
                <div className="card" style={{ padding: '12px', textAlign: 'center' }}>
                    <div style={{ fontSize: '20px', marginBottom: '4px', color: (summary.gross_profit || 0) >= 0 ? 'var(--success)' : 'var(--danger)' }}><FaWallet /></div>
                    <div style={{ fontSize: '16px', fontWeight: '600', fontFamily: 'var(--font-mono)' }}>{formatCurrency(summary.gross_profit || 0)}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Gross Profit</div>
                </div>
            </div>

            <div className="card" style={{ marginBottom: '16px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: '12px' }}>
                    <div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Profit Margin</div>
                        <div style={{ fontSize: '18px', fontWeight: '600', color: (summary.profit_margin || 0) >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                            {summary.profit_margin?.toFixed(1) || 0}%
                        </div>
                    </div>
                    <div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>ROI</div>
                        <div style={{ fontSize: '18px', fontWeight: '600', color: (summary.roi || 0) >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                            {summary.roi?.toFixed(1) || 0}%
                        </div>
                    </div>
                    <div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Total Inputs</div>
                        <div style={{ fontSize: '18px', fontWeight: '600' }}>{summary.input_count || 0}</div>
                    </div>
                    <div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Total Outputs</div>
                        <div style={{ fontSize: '18px', fontWeight: '600' }}>{summary.output_count || 0}</div>
                    </div>
                </div>
            </div>

            {data.break_even && (
                <div className="card" style={{ borderColor: 'rgba(59,130,246,0.3)', background: 'rgba(59,130,246,0.05)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '20px' }}>⚖️</span>
                        <div>
                            <div style={{ fontWeight: '500', fontSize: '14px' }}>Break-Even Point</div>
                            <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                                {data.break_even.quantity.toFixed(1)} {data.break_even.unit}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                    <h4 style={{ fontSize: '13px', marginBottom: '8px', color: 'var(--text-secondary)' }}>Inputs by Type</h4>
                    {data.inputs_by_type && Object.entries(data.inputs_by_type).map(([type, info]) => (
                        <div key={type} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', padding: '4px 0', borderBottom: '1px solid var(--border-color)' }}>
                            <span>{type.charAt(0).toUpperCase() + type.slice(1)}</span>
                            <span style={{ fontWeight: '500' }}>{formatCurrency(info.total)}</span>
                        </div>
                    ))}
                </div>
                <div>
                    <h4 style={{ fontSize: '13px', marginBottom: '8px', color: 'var(--text-secondary)' }}>Outputs by Type</h4>
                    {data.outputs_by_type && Object.entries(data.outputs_by_type).map(([type, info]) => (
                        <div key={type} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', padding: '4px 0', borderBottom: '1px solid var(--border-color)' }}>
                            <span>{type.charAt(0).toUpperCase() + type.slice(1)}</span>
                            <span style={{ fontWeight: '500', color: 'var(--success)' }}>{formatCurrency(info.total)}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default ProfitabilityDashboard;