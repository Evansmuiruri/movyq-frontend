import React, { useState, useEffect, useCallback } from 'react';
import api from '../../utils/api';
import { formatCurrency } from '../../utils/formatters';
import { formatDateTime } from '../business/pos/bizApi';
import { Empty, SectionTitle } from '../business/pos/ui';

/** What this employee saved today in their farm or livestock section (their own entries only). */
const StaffEntries = ({ module, refreshKey }) => {
    const [entries, setEntries] = useState(null);

    const load = useCallback(async () => {
        try {
            const res = await api.get('/staff/my-entries', { params: { module } });
            setEntries(res.data.entries || []);
        } catch (err) {
            setEntries([]);
        }
    }, [module]);

    useEffect(() => { load(); }, [load, refreshKey]);

    if (entries === null) return null;
    return (
        <div>
            <SectionTitle>My entries today</SectionTitle>
            {entries.length === 0 ? (
                <Empty icon="📝" title="Nothing recorded yet today" hint="What you save here shows up for the owner straight away." />
            ) : entries.map((e) => (
                <div key={`${e.kind}-${e.id}`} className="card" style={{ padding: '10px 12px' }}>
                    <div className="list-row">
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '13px', fontWeight: 600 }}>{e.title}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{[e.detail, formatDateTime(e.created_at)].filter(Boolean).join(' • ')}</div>
                        </div>
                        {e.amount !== null && e.amount !== undefined && (
                            <div className="mono" style={{ fontSize: '13px', color: e.direction === 'in' ? 'var(--success)' : 'var(--danger)' }}>
                                {e.direction === 'in' ? '+' : '-'}{formatCurrency(e.amount)}
                            </div>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
};

export default StaffEntries;
