import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { formatDate } from '../../utils/formatters';
import { FaFileAlt, FaDownload, FaTrash, FaFilePdf } from 'react-icons/fa';
import Button from '../shared/Button';

const MODULES = [
    { value: 'business', label: 'Business' },
    { value: 'agriculture', label: 'Farm Season' },
    { value: 'dairy', label: 'Livestock' },
];

const ReportsPage = () => {
    const [module, setModule] = useState('business');
    const [entities, setEntities] = useState([]);
    const [entityId, setEntityId] = useState('');
    const [farmId, setFarmId] = useState('');
    const [farms, setFarms] = useState([]);
    const [reportType, setReportType] = useState('profit-loss');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => { loadReports(); }, []);
    useEffect(() => { loadEntities(); }, [module, farmId]);

    const loadReports = async () => {
        try {
            const res = await api.get('/reports/reports');
            setReports(res.data.reports || []);
        } catch (err) {
            // non-fatal
        }
    };

    const loadEntities = async () => {
        setEntityId('');
        try {
            if (module === 'business') {
                const res = await api.get('/business');
                setEntities((res.data.businesses || []).map((b) => ({ id: b.id, label: b.name })));
            } else if (module === 'dairy') {
                const res = await api.get('/dairy/animals');
                setEntities((res.data.animals || []).map((a) => ({ id: a.id, label: a.name || a.tag_id })));
            } else if (module === 'agriculture') {
                const farmsRes = await api.get('/agriculture/farms');
                setFarms((farmsRes.data.farms || []).map((f) => ({ id: f.id, label: f.name })));
                if (farmId) {
                    const seasonsRes = await api.get(`/agriculture/farms/${farmId}/seasons`);
                    setEntities((seasonsRes.data.seasons || []).map((s) => ({ id: s.id, label: s.name })));
                } else {
                    setEntities([]);
                }
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load data for reports');
        }
    };

    const generateReport = async () => {
        if (!entityId) { setError('Select an item to report on first'); return; }
        if (reportType === 'expenditure' && startDate && endDate && startDate > endDate) {
            setError('The start date cannot be after the end date'); return;
        }
        setLoading(true); setError(''); setSuccess('');
        try {
            const body = { module, id: entityId };
            if (reportType === 'expenditure') {
                if (startDate) body.start_date = startDate;
                if (endDate) body.end_date = endDate;
            }
            const res = await api.post(`/reports/${reportType}`, body);
            const count = res.data?.record_count;
            setSuccess(count !== undefined && reportType === 'expenditure'
                ? `Report generated (${count} record${count === 1 ? '' : 's'}). Download it below.`
                : 'Report generated. Download it below.');
            loadReports();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to generate report');
        } finally {
            setLoading(false);
        }
    };

    // Errors on a blob request arrive as a Blob; read the JSON message out of it.
    const blobErrorMessage = async (err, fallback) => {
        const data = err.response?.data;
        if (data instanceof Blob) {
            try { return JSON.parse(await data.text()).error || fallback; } catch (e) { return fallback; }
        }
        return data?.error || fallback;
    };

    const downloadReport = async (id, fileName) => {
        setError('');
        try {
            const res = await api.get(`/reports/download/${id}`, { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', fileName || 'report.pdf');
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => window.URL.revokeObjectURL(url), 1000);
        } catch (err) {
            setError(await blobErrorMessage(err, 'Failed to download report'));
        }
    };

    const deleteReport = async (id) => {
        if (!window.confirm('Delete this report?')) return;
        try {
            await api.delete(`/reports/${id}`);
            setReports((prev) => prev.filter((r) => r.id !== id));
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to delete report');
        }
    };

    return (
        <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '16px 0', borderBottom: '1px solid var(--border-color)', marginBottom: '16px' }}>
                <div className="module-icon"><FaFileAlt /></div>
                <div>
                    <h1 style={{ fontSize: '18px' }}>Reports</h1>
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Generate PDF profit/loss & expenditure reports</p>
                </div>
            </div>

            {error && <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>{error}</div>}
            {success && <div style={{ background: 'rgba(34,197,94,0.1)', color: 'var(--success)', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>{success}</div>}

            <div className="card">
                <h3 style={{ fontSize: '14px', marginBottom: '12px' }}>Generate a Report</h3>

                <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500' }}>Module</label>
                <select className="input" value={module} onChange={(e) => { setModule(e.target.value); setFarmId(''); }} style={{ appearance: 'auto', marginBottom: '12px' }}>
                    {MODULES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>

                {module === 'agriculture' && (
                    <>
                        <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500' }}>Farm</label>
                        <select className="input" value={farmId} onChange={(e) => setFarmId(e.target.value)} style={{ appearance: 'auto', marginBottom: '12px' }}>
                            <option value="">Select a farm</option>
                            {farms.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                        </select>
                    </>
                )}

                <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500' }}>
                    {module === 'business' ? 'Business' : module === 'dairy' ? 'Animal' : 'Season'}
                </label>
                <select className="input" value={entityId} onChange={(e) => setEntityId(e.target.value)} style={{ appearance: 'auto', marginBottom: '12px' }}>
                    <option value="">Select...</option>
                    {entities.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
                </select>

                <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500' }}>Report Type</label>
                <select className="input" value={reportType} onChange={(e) => setReportType(e.target.value)} style={{ appearance: 'auto', marginBottom: '16px' }}>
                    <option value="profit-loss">Profit / Loss Summary</option>
                    <option value="expenditure">Expenditure Breakdown</option>
                </select>

                {reportType === 'expenditure' && (
                    <div style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
                        <div style={{ flex: 1 }}>
                            <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500' }}>From (optional)</label>
                            <input type="date" className="input" value={startDate} max={endDate || undefined} onChange={(e) => setStartDate(e.target.value)} />
                        </div>
                        <div style={{ flex: 1 }}>
                            <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500' }}>To (optional)</label>
                            <input type="date" className="input" value={endDate} min={startDate || undefined} onChange={(e) => setEndDate(e.target.value)} />
                        </div>
                    </div>
                )}

                <Button fullWidth onClick={generateReport} disabled={loading}>
                    <FaFilePdf /> {loading ? 'Generating...' : 'Generate PDF Report'}
                </Button>
            </div>

            <h3 style={{ fontSize: '14px', margin: '16px 0 8px' }}>Past Reports</h3>
            {reports.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)', fontSize: '13px' }}>No reports generated yet</div>
            ) : (
                reports.map((r) => (
                    <div key={r.id} className="card" style={{ padding: '10px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div className="module-icon"><FaFilePdf /></div>
                        <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '13px', fontWeight: '500' }}>{r.report_type === 'profit_loss' ? 'Profit / Loss' : 'Expenditure'} — {r.module}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{formatDate(r.created_at)}</div>
                        </div>
                        <Button variant="outline" size="small" onClick={() => downloadReport(r.id, r.file_name)} style={{ padding: '6px 10px', width: 'auto' }}><FaDownload /></Button>
                        <Button variant="danger" size="small" onClick={() => deleteReport(r.id)} style={{ padding: '6px 10px', width: 'auto' }}><FaTrash /></Button>
                    </div>
                ))
            )}
        </div>
    );
};

export default ReportsPage;
