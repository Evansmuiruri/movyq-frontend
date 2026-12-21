import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { formatCurrency, formatDateShort } from '../../utils/formatters';
import { FaChartLine, FaCalendar } from 'react-icons/fa';

const ForecastChart = ({ module = 'personal', period = 'month' }) => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        loadData();
    }, [module, period]);

    const loadData = async () => {
        setLoading(true);
        try {
            const response = await api.get('/analytics/spending-trends', {
                params: { module, period }
            });
            setData(response.data);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load forecast data');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <div style={{ textAlign: 'center', padding: '20px' }}><div className="spinner" /></div>;
    }

    if (error) {
        return <div style={{ color: 'var(--danger)', textAlign: 'center', padding: '20px' }}>{error}</div>;
    }

    if (!data || !data.forecast || data.forecast.length === 0) {
        return (
            <div className="card" style={{ textAlign: 'center', padding: '20px' }}>
                <p style={{ color: 'var(--text-secondary)' }}>Not enough data for forecasting</p>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Need at least 7 days of data</p>
            </div>
        );
    }

    return (
        <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <span style={{ fontSize: '20px' }}>📈</span>
                <h4 style={{ fontSize: '14px' }}>Spending Forecast</h4>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', marginLeft: 'auto' }}>
                    Based on last {data.daily?.length || 0} days
                </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {data.forecast.map((day, index) => (
                    <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', width: '60px' }}>
                            {day.day}
                        </div>
                        <div style={{ flex: 1, height: '20px', background: 'var(--bg-primary)', borderRadius: '4px', overflow: 'hidden' }}>
                            <div style={{
                                height: '100%',
                                width: `${Math.min(100, (day.predicted / (data.daily?.reduce((max, d) => Math.max(max, d.total || 0), 0) || 1)) * 100)}%`,
                                background: 'linear-gradient(90deg, var(--secondary), var(--secondary-hover))',
                                borderRadius: '4px',
                                transition: 'width 0.5s ease'
                            }} />
                        </div>
                        <div style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', minWidth: '80px', textAlign: 'right' }}>
                            {formatCurrency(day.predicted)}
                        </div>
                    </div>
                ))}
            </div>

            <div style={{ marginTop: '12px', fontSize: '11px', color: 'var(--text-secondary)', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
                <FaCalendar style={{ marginRight: '4px' }} />
                Forecast is an estimate based on recent spending patterns
            </div>
        </div>
    );
};

export default ForecastChart;