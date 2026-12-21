import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { errMsg } from '../business/pos/bizApi';
import { Loading, ErrorBanner, Empty, Chips } from '../business/pos/ui';
import InputForm from '../agriculture/InputForm';
import LabourForm from '../agriculture/LabourForm';
import OutputForm from '../agriculture/OutputForm';
import StaffEntries from './StaffEntries';

const MODES = [
    { value: 'input', label: 'Farm expense' },
    { value: 'labour', label: 'Labour' },
    { value: 'output', label: 'Produce sale' }
];

/** Employee farm screen: pick a farm and season, then record an expense, labour or a produce sale. */
const StaffFarmPanel = () => {
    const [farms, setFarms] = useState(null);
    const [seasons, setSeasons] = useState([]);
    const [farmId, setFarmId] = useState('');
    const [seasonId, setSeasonId] = useState('');
    const [mode, setMode] = useState('input');
    const [saved, setSaved] = useState(false);
    const [formKey, setFormKey] = useState(0);
    const [error, setError] = useState('');

    useEffect(() => {
        api.get('/agriculture/farms')
            .then((res) => {
                const list = res.data.farms || [];
                setFarms(list);
                if (list.length) setFarmId(String(list[0].id));
            })
            .catch((err) => { setError(errMsg(err, 'Failed to load farms')); setFarms([]); });
    }, []);

    useEffect(() => {
        if (!farmId) { setSeasons([]); setSeasonId(''); return; }
        api.get(`/agriculture/farms/${farmId}/seasons`)
            .then((res) => {
                const list = res.data.seasons || [];
                setSeasons(list);
                const current = list.find((s) => !s.end_date) || list[0];
                setSeasonId(current ? String(current.id) : '');
            })
            .catch((err) => setError(errMsg(err, 'Failed to load seasons')));
    }, [farmId]);

    if (farms === null) return <Loading label="Loading farms..." />;
    if (farms.length === 0) return <div><ErrorBanner message={error} /><Empty icon="🌱" title="No farms yet" hint="The owner needs to add a farm before you can record anything here." /></div>;

    const done = () => { setSaved(true); setFormKey((k) => k + 1); };
    const formProps = { key: `${mode}-${seasonId}-${formKey}`, seasonId: Number(seasonId), onSuccess: done, onCancel: () => setFormKey((k) => k + 1) };

    return (
        <div>
            <ErrorBanner message={error} onClose={() => setError('')} />
            <div className="card">
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <select className="input" style={{ appearance: 'auto', flex: 1, minWidth: '140px' }} value={farmId} onChange={(e) => { setFarmId(e.target.value); setSaved(false); }} aria-label="Farm">
                        {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                    </select>
                    <select className="input" style={{ appearance: 'auto', flex: 1, minWidth: '140px' }} value={seasonId} onChange={(e) => { setSeasonId(e.target.value); setSaved(false); }} aria-label="Season">
                        {seasons.length === 0 && <option value="">No seasons</option>}
                        {seasons.map((s) => <option key={s.id} value={s.id}>{s.name}{s.end_date ? ' (ended)' : ''}</option>)}
                    </select>
                </div>
            </div>

            {!seasonId ? (
                <Empty icon="🌾" title="No season on this farm" hint="The owner needs to start a season before entries can be recorded." />
            ) : (
                <>
                    <Chips options={MODES} value={mode} onChange={(m) => { setMode(m); setSaved(false); }} />
                    <div className="card">
                        {saved && <div role="status" style={{ background: 'rgba(34,197,94,0.1)', color: 'var(--success)', padding: '10px', borderRadius: '8px', marginBottom: '12px', fontSize: '13px' }}>Saved. The owner can see it now.</div>}
                        {mode === 'input' && <InputForm {...formProps} />}
                        {mode === 'labour' && <LabourForm {...formProps} />}
                        {mode === 'output' && <OutputForm {...formProps} />}
                    </div>
                </>
            )}
            <StaffEntries module="farm" refreshKey={formKey} />
        </div>
    );
};

export default StaffFarmPanel;
