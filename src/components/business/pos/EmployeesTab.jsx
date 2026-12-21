import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { FaPlus, FaEdit, FaTrash, FaMoneyBillWave } from 'react-icons/fa';
import { formatCurrency } from '../../../utils/formatters';
import { PAYMENT_METHODS } from '../../../utils/constants';
import Button from '../../shared/Button';
import Modal from '../../shared/Modal';
import FieldsForm from '../../shared/FieldsForm';
import { bizApi, errMsg } from './bizApi';
import { Loading, ErrorBanner, Empty, Stat, smallBtn } from './ui';

const ROLES = ['manager', 'cashier', 'sales attendant', 'stock keeper', 'driver', 'other'].map((r) => ({ value: r, label: r }));
const PAY_TYPES = [
    { value: 'monthly', label: 'Monthly salary' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'daily', label: 'Daily wage' },
    { value: 'commission', label: 'Commission' }
];

const EmployeesTab = ({ businessId, branches }) => {
    const api = useMemo(() => bizApi(businessId), [businessId]);
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [editing, setEditing] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [paying, setPaying] = useState(null);

    const load = useCallback(async () => {
        try {
            const data = await api.get('/employees');
            setEmployees(data.employees || []);
        } catch (err) {
            setError(errMsg(err, 'Failed to load employees'));
        } finally {
            setLoading(false);
        }
    }, [api]);

    useEffect(() => { load(); }, [load]);

    const payroll = employees.reduce((s, e) => s + (e.pay_type === 'monthly' ? e.pay_amount || 0 : 0), 0);

    const remove = async (e) => {
        if (!window.confirm(`Remove ${e.name}?`)) return;
        try { await api.del(`/employees/${e.id}`); load(); } catch (err) { setError(errMsg(err, 'Could not remove employee')); }
    };

    const branchOptions = [{ value: '', label: 'Any branch' }, ...branches.filter((b) => b.is_active).map((b) => ({ value: b.id, label: b.name }))];

    if (loading) return <Loading label="Loading employees..." />;

    return (
        <div>
            <ErrorBanner message={error} onClose={() => setError('')} />
            <div className="stat-grid">
                <Stat label="Staff" value={employees.length} />
                <Stat label="Monthly payroll" value={formatCurrency(payroll)} />
            </div>
            <Button onClick={() => { setEditing(null); setShowForm(true); }} style={{ marginBottom: '12px' }}><FaPlus /> Add employee</Button>

            {employees.length === 0 ? (
                <Empty icon="🧑‍💼" title="No employees yet" hint="Add your staff so sales can be tracked per cashier and salaries recorded." />
            ) : employees.map((e) => (
                <div key={e.id} className="card">
                    <div className="list-row" style={{ alignItems: 'flex-start' }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '14px', fontWeight: 600 }}>{e.name}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                {[e.role, e.branch_name, e.phone, e.pay_amount > 0 && `${formatCurrency(e.pay_amount)} ${e.pay_type}`].filter(Boolean).join(' • ')}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                                {e.sales_count} sales ({formatCurrency(e.sales_total)}) • paid out {formatCurrency(e.total_paid)}
                            </div>
                        </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '10px' }}>
                        <Button size="small" style={smallBtn} onClick={() => setPaying(e)}><FaMoneyBillWave /> Pay</Button>
                        <Button variant="outline" size="small" style={smallBtn} onClick={() => { setEditing(e); setShowForm(true); }}><FaEdit /></Button>
                        <Button variant="danger" size="small" style={smallBtn} onClick={() => remove(e)}><FaTrash /></Button>
                    </div>
                </div>
            ))}

            <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editing ? 'Edit employee' : 'Add employee'}>
                <FieldsForm
                    key={editing ? editing.id : 'new'}
                    fields={[
                        { name: 'name', label: 'Full name', required: true },
                        { name: 'phone', label: 'Phone', type: 'tel', half: true },
                        { name: 'role', label: 'Role', type: 'select', options: ROLES, default: 'cashier', half: true },
                        { name: 'branch_id', label: 'Branch', type: 'select', options: branchOptions },
                        { name: 'pay_type', label: 'Pay type', type: 'select', options: PAY_TYPES, default: 'monthly', half: true },
                        { name: 'pay_amount', label: 'Pay (KSh)', type: 'number', half: true },
                        { name: 'hired_date', label: 'Start date', type: 'date' },
                        { name: 'notes', label: 'Notes', type: 'textarea' }
                    ]}
                    initial={editing ? { ...editing, branch_id: editing.branch_id || '' } : {}}
                    submitLabel={editing ? 'Save changes' : 'Add employee'}
                    onCancel={() => setShowForm(false)}
                    onSubmit={async (v) => {
                        const body = { ...v, branch_id: v.branch_id ? Number(v.branch_id) : undefined };
                        if (editing) await api.put(`/employees/${editing.id}`, body); else await api.post('/employees', body);
                        setShowForm(false);
                        load();
                    }}
                />
            </Modal>

            <Modal isOpen={!!paying} onClose={() => setPaying(null)} title={paying ? `Pay ${paying.name}` : ''} size="small">
                {paying && (
                    <FieldsForm
                        fields={[
                            { name: 'amount', label: 'Amount (KSh)', type: 'number', required: true, default: paying.pay_amount || '' },
                            { name: 'method', label: 'Method', type: 'select', options: PAYMENT_METHODS, default: 'mpesa', half: true },
                            { name: 'reference', label: 'Reference', half: true },
                            { name: 'note', label: 'Note', placeholder: 'e.g. November salary' }
                        ]}
                        submitLabel="Record payment"
                        onCancel={() => setPaying(null)}
                        onSubmit={async (v) => {
                            await api.post(`/employees/${paying.id}/pay`, v);
                            setPaying(null);
                            load();
                        }}
                    />
                )}
            </Modal>
        </div>
    );
};

export default EmployeesTab;
