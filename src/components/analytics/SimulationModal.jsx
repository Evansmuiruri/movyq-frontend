import React, { useState } from 'react';
import api from '../../utils/api';
import { formatCurrency } from '../../utils/formatters';
import Button from '../shared/Button';
import Input from '../shared/Input';
import { FaChartLine, FaWallet, FaCalendar } from 'react-icons/fa';

const SimulationModal = ({ isOpen, onClose }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [result, setResult] = useState(null);
    const [formData, setFormData] = useState({
        current_spend: '',
        target_savings: '',
        category_to_reduce: 'Groceries',
        reduction_percent: 10
    });

    if (!isOpen) return null;

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setResult(null);

        try {
            const response = await api.post('/analytics/simulate', {
                ...formData,
                current_spend: parseFloat(formData.current_spend),
                target_savings: parseFloat(formData.target_savings),
                reduction_percent: parseFloat(formData.reduction_percent)
            });
            setResult(response.data);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to run simulation');
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        onClose();
        setResult(null);
        setError('');
    };

    return (
        <div
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0,0,0,0.8)',
                zIndex: 100,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16px'
            }}
            onClick={handleClose}
        >
            <div
                style={{
                    background: 'var(--bg-secondary)',
                    borderRadius: '16px',
                    maxWidth: '500px',
                    width: '100%',
                    maxHeight: '90vh',
                    overflow: 'auto',
                    padding: '24px',
                    position: 'relative'
                }}
                onClick={(e) => e.stopPropagation()}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                    <span style={{ fontSize: '28px' }}>🔮</span>
                    <h2 style={{ fontSize: '20px' }}>Spending Simulation</h2>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                    See how reducing spending in a category affects your savings goals
                </p>

                {error && (
                    <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
                        {error}
                    </div>
                )}

                {result ? (
                    <div>
                        <div className="card" style={{ background: result.simulation.target_achieved ? 'rgba(34,197,94,0.05)' : 'rgba(245,158,11,0.05)' }}>
                            <div style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px' }}>
                                {result.simulation.target_achieved ? '✅ Target Achieved!' : '📊 Simulation Results'}
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '13px' }}>
                                <div>
                                    <span style={{ color: 'var(--text-secondary)' }}>Monthly Savings</span>
                                    <div style={{ fontWeight: '600', color: 'var(--success)' }}>{formatCurrency(result.simulation.monthly_savings)}</div>
                                </div>
                                <div>
                                    <span style={{ color: 'var(--text-secondary)' }}>Annual Savings</span>
                                    <div style={{ fontWeight: '600', color: 'var(--success)' }}>{formatCurrency(result.simulation.annual_savings)}</div>
                                </div>
                                <div>
                                    <span style={{ color: 'var(--text-secondary)' }}>Projected Spend</span>
                                    <div style={{ fontWeight: '600' }}>{formatCurrency(result.simulation.projected_total_spend)}</div>
                                </div>
                                <div>
                                    <span style={{ color: 'var(--text-secondary)' }}>Months to Target</span>
                                    <div style={{ fontWeight: '600' }}>{result.simulation.months_to_target || 'N/A'}</div>
                                </div>
                            </div>
                        </div>

                        {result.recommendations && (
                            <div className="card" style={{ marginTop: '12px', background: 'rgba(59,130,246,0.05)' }}>
                                <div style={{ fontSize: '13px', fontWeight: '500', marginBottom: '8px' }}>💡 Recommendations</div>
                                {result.recommendations.map((rec, index) => (
                                    <p key={index} style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                                        {rec}
                                    </p>
                                ))}
                            </div>
                        )}

                        <div style={{ marginTop: '16px' }}>
                            <h4 style={{ fontSize: '13px', marginBottom: '8px' }}>Scenario Comparison</h4>
                            {result.scenarios?.map((scenario, index) => (
                                <div key={index} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '6px 0', borderBottom: '1px solid var(--border-color)' }}>
                                    <span>{scenario.name} ({scenario.reduction}% reduction)</span>
                                    <span style={{ fontWeight: '600', color: 'var(--success)' }}>{formatCurrency(scenario.savings)}/month</span>
                                </div>
                            ))}
                        </div>

                        <Button onClick={handleClose} style={{ marginTop: '16px' }}>
                            Done
                        </Button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit}>
                        <Input
                            label="Current Monthly Spending (KSh)"
                            name="current_spend"
                            type="number"
                            value={formData.current_spend}
                            onChange={handleChange}
                            placeholder="e.g., 50000"
                            required
                        />

                        <Input
                            label="Target Monthly Savings (KSh)"
                            name="target_savings"
                            type="number"
                            value={formData.target_savings}
                            onChange={handleChange}
                            placeholder="e.g., 10000"
                            required
                        />

                        <Input
                            label="Category to Reduce"
                            name="category_to_reduce"
                            value={formData.category_to_reduce}
                            onChange={handleChange}
                            placeholder="e.g., Groceries, Transport"
                            required
                        />

                        <Input
                            label="Reduction Percentage (%)"
                            name="reduction_percent"
                            type="number"
                            value={formData.reduction_percent}
                            onChange={handleChange}
                            placeholder="10"
                            required
                            min="1"
                            max="50"
                        />

                        <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                            <Button type="submit" disabled={loading}>
                                {loading ? '⏳ Running...' : '🔮 Run Simulation'}
                            </Button>
                            <Button variant="outline" onClick={handleClose}>Cancel</Button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};

export default SimulationModal;