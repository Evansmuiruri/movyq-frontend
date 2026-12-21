import React, { useState, useEffect } from 'react';
import CaptureBar from '../shared/CaptureBar';
import api from '../../utils/api';
import { formatCurrency } from '../../utils/formatters';
import { FaTimes, FaTractor } from 'react-icons/fa';
import Button from '../shared/Button';
import Input from '../shared/Input';

const AgricultureParseModal = ({ isOpen, onClose, farmId, seasonId }) => {
    const [message, setMessage] = useState('');
    const [parsed, setParsed] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [autoLogged, setAutoLogged] = useState(false);

    if (!isOpen) return null;

    const handleParse = async () => {
        if (!message.trim()) {
            setError('Please paste an SMS message');
            return;
        }

        if (!farmId || !seasonId) {
            setError('Please select a farm and season first');
            return;
        }

        setLoading(true);
        setError('');
        setParsed(null);
        setAutoLogged(false);

        try {
            const response = await api.post('/agriculture/auto-log-input', {
                message,
                farm_id: farmId,
                season_id: seasonId
            });

            if (response.data.auto_logged) {
                setAutoLogged(true);
                setParsed(response.data);
            } else {
                setParsed(response.data);
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to parse SMS');
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        onClose();
        setMessage('');
        setParsed(null);
        setError('');
        setAutoLogged(false);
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
                className="torn-receipt"
                style={{
                    maxWidth: '440px',
                    width: '100%',
                    maxHeight: '90vh',
                    overflow: 'auto'
                }}
                onClick={(e) => e.stopPropagation()}
            >
                <button
                    onClick={handleClose}
                    style={{
                        position: 'absolute',
                        top: '12px',
                        right: '12px',
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-secondary)',
                        fontSize: '20px',
                        cursor: 'pointer',
                        zIndex: 10
                    }}
                >
                    <FaTimes />
                </button>

                <div style={{ paddingTop: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span style={{ fontSize: '24px' }}>🌾</span>
                        <h2 style={{ fontSize: '18px' }}>Auto-Log Farm Input</h2>
                    </div>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                        Paste an M-Pesa SMS to automatically log it as a farm input
                    </p>

                    <CaptureBar kind="text" voice={false} title="Or read it from a screenshot or photo of the message" hint="an M-Pesa confirmation message" onApply={(r) => { setMessage(r.text); setParsed(null); setError(''); }} />
                    <div style={{ marginBottom: '16px' }}>
                        <textarea
                            className="input"
                            placeholder="Paste your M-Pesa SMS here..."
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            rows={4}
                            style={{
                                resize: 'vertical',
                                minHeight: '100px',
                                fontFamily: 'var(--font-body)',
                                lineHeight: '1.5'
                            }}
                        />
                    </div>

                    {error && (
                        <div style={{
                            background: 'rgba(239,68,68,0.1)',
                            color: 'var(--danger)',
                            padding: '10px',
                            borderRadius: '8px',
                            marginBottom: '12px',
                            fontSize: '13px'
                        }}>
                            {error}
                        </div>
                    )}

                    <Button
                        className="btn btn-primary"
                        onClick={handleParse}
                        disabled={loading || !message.trim()}
                    >
                        {loading ? '⏳ Parsing...' : '🌾 Parse & Auto-Log'}
                    </Button>

                    {parsed && (
                        <div style={{
                            marginTop: '16px',
                            border: '1px solid var(--border-color)',
                            borderRadius: '8px',
                            padding: '16px',
                            background: autoLogged ? 'rgba(34,197,94,0.05)' : 'rgba(59,130,246,0.05)'
                        }}>
                            {autoLogged ? (
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                                        <span style={{ fontSize: '24px' }}>✅</span>
                                        <div>
                                            <div style={{ fontWeight: '600', fontSize: '16px', color: 'var(--success)' }}>
                                                Auto-Logged Successfully!
                                            </div>
                                            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                                                {parsed.input_type} purchase logged
                                            </div>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                        <span>Amount: <strong>{formatCurrency(parsed.transaction?.amount || 0)}</strong></span>
                                        <span>Type: <strong>{parsed.input_type}</strong></span>
                                    </div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                                        {parsed.transaction?.counterparty || 'Unknown supplier'}
                                    </div>
                                    <Button onClick={handleClose} style={{ marginTop: '12px' }}>
                                        Done
                                    </Button>
                                </div>
                            ) : (
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                                        <span style={{ fontSize: '24px' }}>📄</span>
                                        <div>
                                            <div style={{ fontWeight: '600', fontSize: '16px' }}>
                                                {formatCurrency(parsed.transaction?.amount || 0)}
                                            </div>
                                            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                                                {parsed.transaction?.counterparty || 'Unknown'} • {parsed.transaction?.type || 'Unknown type'}
                                            </div>
                                        </div>
                                    </div>
                                    <div style={{ fontSize: '12px', color: 'var(--warning)', marginTop: '4px' }}>
                                        ⚠️ Not identified as agriculture input. You can still add it manually.
                                    </div>
                                    <Button variant="outline" onClick={handleClose} style={{ marginTop: '12px' }}>
                                        Close
                                    </Button>
                                </div>
                            )}
                        </div>
                    )}

                    <div style={{
                        marginTop: '16px',
                        fontSize: '12px',
                        color: 'var(--text-secondary)',
                        borderTop: '1px solid var(--border-color)',
                        paddingTop: '12px'
                    }}>
                        <p>🌾 Supports: Seed, Fertilizer, Pesticide, Herbicide, Labour, Machinery, Transport, Storage, Irrigation</p>
                        <p>📌 The SMS will be automatically categorized and logged to the selected season</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AgricultureParseModal;