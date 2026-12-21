import React, { useState } from 'react';
import { FaPlus, FaEdit, FaTrash, FaStore } from 'react-icons/fa';
import { formatCurrency } from '../../../utils/formatters';
import Button from '../../shared/Button';
import Modal from '../../shared/Modal';
import FieldsForm from '../../shared/FieldsForm';
import { errMsg } from './bizApi';
import { ErrorBanner, Empty, smallBtn } from './ui';

const BranchesTab = ({ api, branches, branchId, onSelect, onChanged }) => {
    const [editing, setEditing] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [error, setError] = useState('');

    const remove = async (b) => {
        if (!window.confirm(`Delete ${b.name}?`)) return;
        try {
            const res = await api.del(`/branches/${b.id}`);
            if (res.message) setError(res.message);
            onChanged();
        } catch (err) {
            setError(errMsg(err, 'Could not delete branch'));
        }
    };

    const toggleActive = async (b) => {
        try {
            await api.put(`/branches/${b.id}`, { is_active: b.is_active ? 0 : 1 });
            onChanged();
        } catch (err) {
            setError(errMsg(err, 'Could not update branch'));
        }
    };

    return (
        <div>
            <ErrorBanner message={error} onClose={() => setError('')} />
            <Button onClick={() => { setEditing(null); setShowForm(true); }} style={{ marginBottom: '12px' }}><FaPlus /> Add branch</Button>

            {branches.length === 0 ? <Empty icon="🏬" title="No branches" /> : branches.map((b) => (
                <div key={b.id} className="card" style={{ opacity: b.is_active ? 1 : 0.6 }}>
                    <div className="list-row" style={{ alignItems: 'flex-start' }}>
                        <div className="module-icon"><FaStore /></div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '14px', fontWeight: 600 }}>
                                {b.name}{' '}
                                {b.is_main ? <span className="badge" style={{ background: 'var(--secondary)' }}>main</span> : null}
                                {!b.is_active && <span className="badge" style={{ background: 'var(--text-secondary)' }}>inactive</span>}
                                {b.id === branchId && <span className="badge" style={{ background: 'var(--success)', marginLeft: '4px' }}>working here</span>}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                {[b.location, b.phone].filter(Boolean).join(' • ') || 'No location set'}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                                {b.sales_count} sales ({formatCurrency(b.sales_total)}) • {b.employee_count} staff
                            </div>
                        </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '10px' }}>
                        {b.is_active && b.id !== branchId && <Button size="small" style={smallBtn} onClick={() => onSelect(b.id)}>Work from here</Button>}
                        {!b.is_main && <Button variant="outline" size="small" style={smallBtn} onClick={() => toggleActive(b)}>{b.is_active ? 'Deactivate' : 'Activate'}</Button>}
                        <Button variant="outline" size="small" style={smallBtn} onClick={() => { setEditing(b); setShowForm(true); }}><FaEdit /></Button>
                        {!b.is_main && <Button variant="danger" size="small" style={smallBtn} onClick={() => remove(b)}><FaTrash /></Button>}
                    </div>
                </div>
            ))}

            <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editing ? 'Edit branch' : 'Add branch'} size="small">
                <FieldsForm
                    key={editing ? editing.id : 'new'}
                    fields={[
                        { name: 'name', label: 'Branch name', required: true },
                        { name: 'location', label: 'Location' },
                        { name: 'phone', label: 'Phone', type: 'tel' }
                    ]}
                    initial={editing || {}}
                    submitLabel={editing ? 'Save changes' : 'Add branch'}
                    onCancel={() => setShowForm(false)}
                    onSubmit={async (v) => {
                        if (editing) await api.put(`/branches/${editing.id}`, v); else await api.post('/branches', v);
                        setShowForm(false);
                        onChanged();
                    }}
                />
            </Modal>
        </div>
    );
};

export default BranchesTab;
