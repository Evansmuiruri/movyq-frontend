import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { formatCurrency } from '../../utils/formatters';
import { FaTractor, FaPlus, FaEdit, FaTrash, FaChartLine } from 'react-icons/fa';
import Button from '../shared/Button';
import Modal from '../shared/Modal';
import FarmForm from './FarmForm';
import SeasonList from './SeasonList';
import ProfitabilityDashboard from './ProfitabilityDashboard';

const FarmList = () => {
    const [farms, setFarms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingFarm, setEditingFarm] = useState(null);
    const [selectedFarm, setSelectedFarm] = useState(null);
    const [showSeasons, setShowSeasons] = useState(false);
    const [showProfitability, setShowProfitability] = useState(false);

    useEffect(() => {
        loadFarms();
    }, []);

    const loadFarms = async () => {
        setLoading(true);
        try {
            const response = await api.get('/agriculture/farms');
            setFarms(response.data.farms || []);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load farms');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this farm?')) return;
        try {
            await api.delete(`/agriculture/farms/${id}`);
            loadFarms();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to delete farm');
        }
    };

    if (loading && farms.length === 0) {
        return (
            <div style={{ textAlign: 'center', padding: '40px' }}>
                <div className="spinner" style={{ margin: '0 auto' }} />
            </div>
        );
    }

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h2 style={{ fontSize: '18px' }}>My Farms</h2>
                <Button onClick={() => { setEditingFarm(null); setShowForm(true); }}>
                    <FaPlus /> Add Farm
                </Button>
            </div>

            {error && (
                <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
                    {error}
                </div>
            )}

            {farms.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
                    <p style={{ fontSize: '48px', marginBottom: '8px' }}>🌾</p>
                    <h3 style={{ fontSize: '16px' }}>No farms yet</h3>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Add your first farm to start tracking</p>
                    <Button onClick={() => { setEditingFarm(null); setShowForm(true); }} style={{ marginTop: '16px' }}>
                        <FaPlus /> Add Farm
                    </Button>
                </div>
            ) : (
                farms.map((farm) => (
                    <div key={farm.id} className="card">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{ fontSize: '32px' }}><FaTractor /></div>
                            <div style={{ flex: 1 }}>
                                <h3 style={{ fontSize: '16px', fontWeight: '600' }}>{farm.name}</h3>
                                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                                    {farm.crop_type || 'Mixed'} • {farm.size || 0} {farm.size_unit || 'acres'}
                                    {farm.location && ` • ${farm.location}`}
                                </p>
                                <p style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                    Seasons: {farm.season_count || 0} • Inputs: {farm.input_count || 0} • Outputs: {farm.output_count || 0}
                                </p>
                            </div>
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                <Button variant="outline" size="small" onClick={() => { setSelectedFarm(farm); setShowProfitability(true); }} style={{ padding: '6px 10px', fontSize: '12px', width: 'auto' }}>
                                    <FaChartLine /> Profit
                                </Button>
                                <Button variant="outline" size="small" onClick={() => { setSelectedFarm(farm); setShowSeasons(true); }} style={{ padding: '6px 10px', fontSize: '12px', width: 'auto' }}>
                                    Seasons
                                </Button>
                                <Button variant="outline" size="small" onClick={() => { setEditingFarm(farm); setShowForm(true); }} style={{ padding: '6px 10px', fontSize: '12px', width: 'auto' }}>
                                    <FaEdit />
                                </Button>
                                <Button variant="danger" size="small" onClick={() => handleDelete(farm.id)} style={{ padding: '6px 10px', fontSize: '12px', width: 'auto' }}>
                                    <FaTrash />
                                </Button>
                            </div>
                        </div>
                    </div>
                ))
            )}

            <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editingFarm ? 'Edit Farm' : 'Add Farm'}>
                <FarmForm farm={editingFarm} onSuccess={() => { setShowForm(false); loadFarms(); }} onCancel={() => setShowForm(false)} />
            </Modal>

            <Modal isOpen={showSeasons} onClose={() => setShowSeasons(false)} title={`${selectedFarm?.name} - Seasons`} size="large">
                {selectedFarm && <SeasonList farmId={selectedFarm.id} onClose={() => setShowSeasons(false)} />}
            </Modal>

            <Modal isOpen={showProfitability} onClose={() => setShowProfitability(false)} title={`${selectedFarm?.name} - Profitability`} size="large">
                {selectedFarm && <ProfitabilityDashboard farmId={selectedFarm.id} onClose={() => setShowProfitability(false)} />}
            </Modal>
        </div>
    );
};

export default FarmList;