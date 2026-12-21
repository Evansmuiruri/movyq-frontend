import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { formatCurrency, formatDateShort } from '../../utils/formatters';
import { FaPlus, FaEdit, FaTrash, FaSeedling } from 'react-icons/fa';
import Button from '../shared/Button';
import Modal from '../shared/Modal';
import SeasonForm from './SeasonForm';
import InputList from './InputList';
import OutputList from './OutputList';
import LabourList from './LabourList';

const SeasonList = ({ farmId, onClose }) => {
    const [seasons, setSeasons] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingSeason, setEditingSeason] = useState(null);
    const [selectedSeason, setSelectedSeason] = useState(null);
    const [showInputs, setShowInputs] = useState(false);
    const [showOutputs, setShowOutputs] = useState(false);
    const [showLabour, setShowLabour] = useState(false);

    useEffect(() => {
        loadSeasons();
    }, [farmId]);

    const loadSeasons = async () => {
        setLoading(true);
        try {
            const response = await api.get(`/agriculture/farms/${farmId}/seasons`);
            setSeasons(response.data.seasons || []);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load seasons');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this season? This will also delete all inputs and outputs.')) return;
        try {
            await api.delete(`/agriculture/seasons/${id}`);
            loadSeasons();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to delete season');
        }
    };

    if (loading && seasons.length === 0) {
        return <div style={{ textAlign: 'center', padding: '20px' }}><div className="spinner" /></div>;
    }

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '16px' }}>Farming Seasons</h3>
                <Button variant="outline" size="small" onClick={() => { setEditingSeason(null); setShowForm(true); }}>
                    <FaPlus /> Add Season
                </Button>
            </div>

            {error && <div style={{ color: 'var(--danger)', marginBottom: '12px' }}>{error}</div>}

            {seasons.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)' }}>
                    No seasons added yet
                </div>
            ) : (
                seasons.map((season) => (
                    <div key={season.id} className="card" style={{ padding: '12px', marginBottom: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <span style={{ fontSize: '24px' }}><FaSeedling /></span>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: '500', fontSize: '14px' }}>{season.name}</div>
                                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                    {season.crop_type || 'Mixed'} • {formatDateShort(season.start_date)} - {season.end_date ? formatDateShort(season.end_date) : 'Ongoing'}
                                    {season.total_input_cost !== undefined && ` • Inputs: ${formatCurrency(season.total_input_cost || 0)}`}
                                    {season.total_output_value !== undefined && ` • Outputs: ${formatCurrency(season.total_output_value || 0)}`}
                                </div>
                            </div>
                            <div style={{ display: 'flex', gap: '6px' }}>
                                <Button variant="outline" size="small" onClick={() => { setSelectedSeason(season); setShowInputs(true); }} style={{ padding: '4px 8px', fontSize: '11px', width: 'auto' }}>Inputs</Button>
                                <Button variant="outline" size="small" onClick={() => { setSelectedSeason(season); setShowOutputs(true); }} style={{ padding: '4px 8px', fontSize: '11px', width: 'auto' }}>Outputs</Button>
                                <Button variant="outline" size="small" onClick={() => { setSelectedSeason(season); setShowLabour(true); }} style={{ padding: '4px 8px', fontSize: '11px', width: 'auto' }}>Labour</Button>
                                <Button variant="outline" size="small" onClick={() => { setEditingSeason(season); setShowForm(true); }} style={{ padding: '4px 8px', fontSize: '11px', width: 'auto' }}><FaEdit /></Button>
                                <Button variant="danger" size="small" onClick={() => handleDelete(season.id)} style={{ padding: '4px 8px', fontSize: '11px', width: 'auto' }}><FaTrash /></Button>
                            </div>
                        </div>
                    </div>
                ))
            )}

            <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editingSeason ? 'Edit Season' : 'Add Season'}>
                <SeasonForm farmId={farmId} season={editingSeason} onSuccess={() => { setShowForm(false); loadSeasons(); }} onCancel={() => setShowForm(false)} />
            </Modal>

            <Modal isOpen={showInputs} onClose={() => setShowInputs(false)} title={`${selectedSeason?.name} - Inputs`} size="large">
                {selectedSeason && <InputList seasonId={selectedSeason.id} onClose={() => setShowInputs(false)} />}
            </Modal>

            <Modal isOpen={showOutputs} onClose={() => setShowOutputs(false)} title={`${selectedSeason?.name} - Outputs`} size="large">
                {selectedSeason && <OutputList seasonId={selectedSeason.id} onClose={() => setShowOutputs(false)} />}
            </Modal>

            <Modal isOpen={showLabour} onClose={() => setShowLabour(false)} title={`${selectedSeason?.name} - Labour & Wages`} size="large">
                {selectedSeason && <LabourList seasonId={selectedSeason.id} onClose={() => setShowLabour(false)} />}
            </Modal>
        </div>
    );
};

export default SeasonList;