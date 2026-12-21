import React, { useState, useEffect, useCallback, useRef } from 'react';
import { FaPlus, FaKey, FaTrash, FaCopy, FaSyncAlt, FaUserSlash, FaUserCheck, FaUnlock, FaSlidersH } from 'react-icons/fa';
import api from '../../utils/api';
import { formatCurrency } from '../../utils/formatters';
import Button from '../shared/Button';
import Modal from '../shared/Modal';
import FieldsForm from '../shared/FieldsForm';
import Input from '../shared/Input';
import { errMsg, formatDateTime } from '../business/pos/bizApi';
import { Loading, ErrorBanner, Empty, Stat, SectionTitle, smallBtn } from '../business/pos/ui';

const ROLES = ['cashier', 'sales attendant', 'manager', 'stock keeper', 'other'].map((r) => ({ value: r, label: r }));
const POLL_MS = 15000;

const SECTIONS = [
    { key: 'can_business', label: 'Business', hint: 'Record sales and expenses at the till' },
    { key: 'can_farm', label: 'Farm', hint: 'Record farm expenses, labour and produce sales' },
    { key: 'can_livestock', label: 'Livestock', hint: 'Record milk, eggs, feed, vet and acaricide costs, and livestock sales' }
];

const ACTION_LABEL = {
    login: { icon: '🔓', text: 'signed in' },
    login_failed: { icon: '⚠️', text: 'failed sign-in' },
    sale: { icon: '🛒', text: 'recorded a sale' },
    expense: { icon: '🧾', text: 'recorded an expense' },
    farm_input: { icon: '🌱', text: 'recorded a farm expense' },
    farm_labour: { icon: '👷', text: 'recorded farm labour' },
    farm_sale: { icon: '🌽', text: 'recorded a produce sale' },
    milk: { icon: '🥛', text: 'recorded milk' },
    eggs: { icon: '🥚', text: 'recorded eggs' },
    feed: { icon: '🌾', text: 'recorded a feed cost' },
    vet: { icon: '💉', text: 'recorded a vet cost' },
    acaricide: { icon: '🧴', text: 'recorded an acaricide cost' },
    milk_sale: { icon: '🥛', text: 'recorded a milk sale' },
    livestock_sale: { icon: '🐄', text: 'recorded a livestock sale' }
};

const passwordFields = [
    { name: 'password', label: 'New password', type: 'password', required: true, hint: 'At least 6 characters. Tell the employee; they cannot see it again.' },
    { name: 'confirm', label: 'Repeat password', type: 'password', required: true }
];

const checkPasswords = (v) => {
    if (v.password !== v.confirm) throw new Error('The two passwords do not match');
};

const sectionNames = (a) => SECTIONS.filter((s) => a[s.key]).map((s) => s.label).join(', ') || 'No sections';

/** Which sections a person can work in, plus the business and branch when Business is ticked. */
const AccessPicker = ({ value, onChange, businesses, showBranch }) => {
    const set = (patch) => onChange({ ...value, ...patch });
    const chosen = businesses.find((b) => b.id === Number(value.business_id)) || (businesses.length === 1 ? businesses[0] : null);
    const branchOptions = [{ value: '', label: 'Any branch' }, ...((chosen && chosen.branches) || []).filter((b) => b.is_active).map((b) => ({ value: b.id, label: b.name }))];
    return (
        <div style={{ marginBottom: '16px' }}>
            <div style={{ fontSize: '14px', fontWeight: 500, marginBottom: '6px' }}>Can work in</div>
            {SECTIONS.map((s) => (
                <label key={s.key} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '13px', padding: '6px 0', cursor: 'pointer' }}>
                    <input type="checkbox" checked={!!value[s.key]} style={{ marginTop: '3px' }}
                        disabled={s.key === 'can_business' && businesses.length === 0 && !value[s.key]}
                        onChange={(e) => set({ [s.key]: e.target.checked })} />
                    <span>
                        <strong>{s.label}</strong>
                        <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)' }}>
                            {s.key === 'can_business' && businesses.length === 0 ? 'Add a business first to give business access' : s.hint}
                        </span>
                    </span>
                </label>
            ))}
            {value.can_business && businesses.length > 1 && (
                <div style={{ marginTop: '8px' }}>
                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: 500 }}>Which business</label>
                    <select className="input" style={{ appearance: 'auto' }} value={value.business_id || ''} onChange={(e) => set({ business_id: e.target.value, branch_id: '' })}>
                        <option value="">Choose a business</option>
                        {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                </div>
            )}
            {showBranch && value.can_business && branchOptions.length > 1 && (
                <div style={{ marginTop: '8px' }}>
                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: 500 }}>Branch</label>
                    <select className="input" style={{ appearance: 'auto' }} value={value.branch_id || ''} onChange={(e) => set({ branch_id: e.target.value })}>
                        {branchOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                </div>
            )}
            <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '6px' }}>
                Employees can only record entries. They cannot edit or delete anything, change your animals or stock, or see profit, income totals or reports.
            </p>
        </div>
    );
};

const AddEmployeeForm = ({ businesses, defaultBusinessId, onSubmit, onCancel }) => {
    const [v, setV] = useState({
        display_name: '', username: '', password: '', confirm: '', phone: '', role: 'cashier',
        can_business: !!defaultBusinessId, can_farm: false, can_livestock: false,
        business_id: defaultBusinessId ? String(defaultBusinessId) : '', branch_id: ''
    });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const set = (patch) => setV((prev) => ({ ...prev, ...patch }));

    const submit = async (e) => {
        e.preventDefault();
        setError('');
        if (v.password !== v.confirm) return setError('The two passwords do not match');
        if (!v.can_business && !v.can_farm && !v.can_livestock) return setError('Choose at least one section this employee can work in');
        setBusy(true);
        try {
            const body = {
                display_name: v.display_name.trim(), username: v.username.trim(), password: v.password,
                can_business: v.can_business, can_farm: v.can_farm, can_livestock: v.can_livestock
            };
            if (v.can_business) {
                if (v.business_id) body.business_id = Number(v.business_id);
                if (v.branch_id) body.branch_id = Number(v.branch_id);
                if (v.phone) body.phone = v.phone.trim();
                body.role = v.role;
            }
            await onSubmit(body);
        } catch (err) {
            setError(errMsg(err, err?.message || 'Could not create the login'));
            setBusy(false);
        }
    };

    return (
        <form onSubmit={submit}>
            {error && <div role="alert" style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '13px' }}>{error}</div>}
            <Input label="Employee name" name="display_name" value={v.display_name} required onChange={(e) => set({ display_name: e.target.value })} />
            <Input label="Username" voice={false} name="username" value={v.username} required autoCapitalize="none" onChange={(e) => set({ username: e.target.value })} />
            <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '-10px', marginBottom: '12px' }}>Letters and numbers, 3 or more. They type this to sign in.</p>
            <Input label="Password" name="password" type="password" value={v.password} required onChange={(e) => set({ password: e.target.value })} />
            <Input label="Repeat password" name="confirm" type="password" value={v.confirm} required onChange={(e) => set({ confirm: e.target.value })} />
            <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '-10px', marginBottom: '12px' }}>At least 6 characters. Tell the employee; they cannot see it again.</p>
            <AccessPicker value={v} onChange={setV} businesses={businesses} showBranch />
            {v.can_business && (
                <div style={{ display: 'flex', gap: '12px' }}>
                    <div style={{ flex: 1 }}><Input label="Phone" name="phone" type="tel" value={v.phone} onChange={(e) => set({ phone: e.target.value })} /></div>
                    <div style={{ flex: 1 }}>
                        <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: 500 }}>Role</label>
                        <select className="input" style={{ appearance: 'auto' }} value={v.role} onChange={(e) => set({ role: e.target.value })}>
                            {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                        </select>
                    </div>
                </div>
            )}
            <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                <Button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Create login'}</Button>
                <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
            </div>
        </form>
    );
};

const AccessForm = ({ account, businesses, onSubmit, onCancel }) => {
    const [v, setV] = useState({
        can_business: account.can_business, can_farm: account.can_farm, can_livestock: account.can_livestock,
        business_id: account.business_id ? String(account.business_id) : ''
    });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const submit = async (e) => {
        e.preventDefault();
        setError('');
        if (!v.can_business && !v.can_farm && !v.can_livestock) return setError('Choose at least one section. To stop someone working, disable their login instead.');
        setBusy(true);
        try {
            await onSubmit({ can_business: v.can_business, can_farm: v.can_farm, can_livestock: v.can_livestock, business_id: v.can_business && v.business_id ? Number(v.business_id) : undefined });
        } catch (err) {
            setError(errMsg(err, err?.message || 'Could not save'));
            setBusy(false);
        }
    };
    return (
        <form onSubmit={submit}>
            {error && <div role="alert" style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '13px' }}>{error}</div>}
            <AccessPicker value={v} onChange={setV} businesses={businesses} />
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '12px' }}>{account.display_name} will be signed out and see the new sections the next time they sign in.</p>
            <div style={{ display: 'flex', gap: '12px' }}>
                <Button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save access'}</Button>
                <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
            </div>
        </form>
    );
};

/**
 * Owner-only screen: give employees their own logins for the Business, Farm and Livestock sections,
 * and watch what they record as they record it. `businessId` is set when this is opened inside a
 * business, which adds that business's price-flexibility switch and pre-selects Business for new logins.
 */
const TeamManager = ({ businessId = null }) => {
    const [data, setData] = useState(null);
    const [activity, setActivity] = useState([]);
    const [filter, setFilter] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [showAdd, setShowAdd] = useState(false);
    const [resetFor, setResetFor] = useState(null);
    const [accessFor, setAccessFor] = useState(null);
    const latestId = useRef(0);

    const loadAccounts = useCallback(async () => {
        try {
            const res = await api.get('/team');
            setData(res.data);
        } catch (err) {
            setError(errMsg(err, 'Failed to load employee accounts'));
        } finally {
            setLoading(false);
        }
    }, []);

    const loadActivity = useCallback(async (reset = false) => {
        try {
            const params = { limit: 50 };
            if (filter) params.staff_id = filter;
            if (!reset && latestId.current) params.since_id = latestId.current;
            const res = (await api.get('/team/activity', { params })).data;
            if (reset) setActivity(res.activity || []);
            else if ((res.activity || []).length) setActivity((prev) => [...res.activity, ...prev].slice(0, 100));
            if (reset || res.activity?.length) latestId.current = res.latest_id || latestId.current;
        } catch (err) {
            /* a missed refresh is fine; the next one will catch up */
        }
    }, [filter]);

    useEffect(() => { loadAccounts(); }, [loadAccounts]);

    // Live feed: refresh every few seconds while this screen is open and visible
    useEffect(() => {
        latestId.current = 0;
        loadActivity(true);
        const timer = setInterval(() => {
            if (document.visibilityState === 'hidden') return;
            loadActivity(false);
            loadAccounts();
        }, POLL_MS);
        return () => clearInterval(timer);
    }, [loadActivity, loadAccounts]);

    const run = async (fn, okMessage) => {
        setError(''); setNotice('');
        try {
            await fn();
            if (okMessage) setNotice(okMessage);
            await loadAccounts();
        } catch (err) {
            setError(errMsg(err, 'That did not work. Please try again.'));
        }
    };

    const copyCode = async () => {
        try {
            await navigator.clipboard.writeText(data.staff_code);
            setNotice('Team code copied.');
        } catch (err) {
            setNotice('Copy is not available here. Select the code and copy it by hand.');
        }
    };

    const regenerate = () => {
        if (!window.confirm('Make a new team code? Employees must use the new code the next time they sign in. Anyone already signed in stays signed in.')) return;
        run(async () => { await api.post('/team/code/regenerate', {}); }, 'New team code created. Share it with your employees.');
    };

    const toggleActive = (acc) => {
        const disabling = !!acc.is_active;
        if (disabling && !window.confirm(`Disable ${acc.display_name}? They will be signed out straight away.`)) return;
        run(() => api.put(`/team/accounts/${acc.id}`, { is_active: !disabling }), disabling ? `${acc.display_name} was signed out and disabled.` : `${acc.display_name} can sign in again.`);
    };

    const remove = (acc) => {
        if (!window.confirm(`Remove ${acc.display_name}'s login? Their past entries are kept.`)) return;
        run(() => api.delete(`/team/accounts/${acc.id}`), 'Login removed.');
    };

    const toggleDiscount = (id, checked) => run(() => api.put(`/business/${id}/staff-settings`, { staff_can_discount: checked }),
        checked ? 'Employees can now change prices, give discounts and sell custom items.' : 'Employees now sell at listed prices only.');

    if (loading) return <Loading label="Loading employee accounts..." />;
    if (!data) return <ErrorBanner message={error || 'Could not load employee accounts'} />;

    const accounts = data.accounts || [];
    const businesses = data.businesses || [];
    const shownAccounts = businessId ? accounts.filter((a) => !a.can_business || a.business_id === businessId || a.can_farm || a.can_livestock) : accounts;
    const todaySales = accounts.reduce((s, a) => s + (a.today_sales_total || 0), 0);
    const todayCount = accounts.reduce((s, a) => s + (a.today_sales_count || 0), 0);
    const todayExpenses = accounts.reduce((s, a) => s + (a.today_expenses_total || 0), 0);
    const todayField = accounts.reduce((s, a) => s + (a.today_field_entries || 0), 0);
    const discountBusinesses = businessId ? businesses.filter((b) => b.id === businessId) : businesses;

    return (
        <div>
            <ErrorBanner message={error} onClose={() => setError('')} />
            {notice && <div role="status" style={{ background: 'rgba(34,197,94,0.1)', color: 'var(--success)', padding: '10px 12px', borderRadius: '8px', marginBottom: '12px', fontSize: '13px' }}>{notice}</div>}

            <div className="stat-grid">
                <Stat label="Employee logins" value={accounts.filter((a) => a.is_active).length} />
                {businesses.length > 0 && <Stat label="Sales today (all staff)" value={formatCurrency(todaySales)} sub={`${todayCount} sale${todayCount === 1 ? '' : 's'}`} />}
                {businesses.length > 0 && <Stat label="Business expenses today" value={formatCurrency(todayExpenses)} />}
                <Stat label="Farm and livestock entries today" value={todayField} />
            </div>

            <div className="card">
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Team code for employee sign-in</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', margin: '6px 0' }}>
                    <span className="staff-code" aria-label="Team code">{data.staff_code}</span>
                    <Button variant="outline" size="small" style={smallBtn} onClick={copyCode}><FaCopy /> Copy</Button>
                    <Button variant="outline" size="small" style={smallBtn} onClick={regenerate}><FaSyncAlt /> New code</Button>
                </div>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    Employees open the app, choose <strong>Employee</strong>, and enter this code with their own username and password.
                    They only see the sections you give them and can only record entries; everything they save goes straight to your account under their name.
                </p>
            </div>

            {discountBusinesses.map((b) => (
                <div className="card" key={b.id}>
                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '13px', cursor: 'pointer' }}>
                        <input type="checkbox" checked={!!b.staff_can_discount} onChange={(e) => toggleDiscount(b.id, e.target.checked)} style={{ marginTop: '3px' }} />
                        <span>
                            {discountBusinesses.length > 1 || !businessId ? `${b.name}: ` : ''}Allow employees to change prices, give discounts and sell items that are not in inventory
                            <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                                Off by default: employees sell at the listed price only. Every sale is still recorded under their name.
                            </span>
                        </span>
                    </label>
                </div>
            ))}

            <Button onClick={() => setShowAdd(true)} style={{ marginBottom: '12px' }}><FaPlus /> Add employee login</Button>

            {shownAccounts.length === 0 ? (
                <Empty icon="🔐" title="No employee logins yet" hint="Create a login for each person who records sales, farm work or livestock records. Each gets their own username and password, and you choose where they can work." />
            ) : shownAccounts.map((a) => (
                <div key={a.id} className="card" style={{ opacity: a.is_active ? 1 : 0.65 }}>
                    <div className="list-row" style={{ alignItems: 'flex-start' }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '14px', fontWeight: 600 }}>
                                {a.display_name}{' '}
                                {!a.is_active && <span className="badge" style={{ background: 'var(--text-secondary)' }}>disabled</span>}{' '}
                                {a.is_locked && <span className="badge" style={{ background: 'var(--warning)' }}>locked</span>}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                Username: <span className="mono">{a.username}</span> • Works in: {sectionNames(a)}
                                {a.can_business && a.business_name ? ` (${a.business_name}${a.branch_name ? `, ${a.branch_name}` : ''})` : ''}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                                Today: {[
                                    a.can_business && `${a.today_sales_count} sale${a.today_sales_count === 1 ? '' : 's'} (${formatCurrency(a.today_sales_total)}), expenses ${formatCurrency(a.today_expenses_total)}`,
                                    (a.can_farm || a.can_livestock) && `${a.today_field_entries} farm or livestock entr${a.today_field_entries === 1 ? 'y' : 'ies'}`
                                ].filter(Boolean).join(' • ')}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                {a.last_login_at ? `Last sign-in ${formatDateTime(a.last_login_at)}` : 'Has not signed in yet'}
                            </div>
                        </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '10px' }}>
                        <Button variant="outline" size="small" style={smallBtn} onClick={() => setAccessFor(a)}><FaSlidersH /> Access</Button>
                        <Button variant="outline" size="small" style={smallBtn} onClick={() => setResetFor(a)}><FaKey /> Reset password</Button>
                        {a.is_locked && <Button variant="outline" size="small" style={smallBtn} onClick={() => run(() => api.put(`/team/accounts/${a.id}`, { unlock: true }), 'Account unlocked.')}><FaUnlock /> Unlock</Button>}
                        <Button variant="outline" size="small" style={smallBtn} onClick={() => toggleActive(a)}>
                            {a.is_active ? <><FaUserSlash /> Disable</> : <><FaUserCheck /> Enable</>}
                        </Button>
                        <Button variant="danger" size="small" style={smallBtn} onClick={() => remove(a)}><FaTrash /></Button>
                    </div>
                </div>
            ))}

            <SectionTitle right={
                <select className="input" style={{ appearance: 'auto', width: 'auto', padding: '4px 8px', fontSize: '12px' }} value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter activity by employee">
                    <option value="">Everyone</option>
                    {accounts.map((a) => <option key={a.id} value={a.id}>{a.display_name}</option>)}
                </select>
            }>Live activity</SectionTitle>
            <div className="card">
                {activity.length === 0 ? (
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Nothing yet. Sales, expenses, farm work, milk and egg records and sign-ins from your employees appear here as they happen.</p>
                ) : activity.map((a) => {
                    const meta = ACTION_LABEL[a.action] || { icon: '•', text: a.action };
                    return (
                        <div key={a.id} className="activity-row">
                            <span aria-hidden="true">{meta.icon}</span>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div><strong>{a.staff_name || 'Employee'}</strong> {meta.text}</div>
                                {a.summary && <div style={{ color: 'var(--text-secondary)' }}>{a.summary}</div>}
                                <div style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>{formatDateTime(a.created_at)}</div>
                            </div>
                            {a.amount !== null && a.amount !== undefined && <div className="mono" style={{ whiteSpace: 'nowrap' }}>{formatCurrency(a.amount)}</div>}
                        </div>
                    );
                })}
            </div>

            <Modal isOpen={showAdd} onClose={() => setShowAdd(false)} title="Add employee login">
                <AddEmployeeForm
                    businesses={businesses}
                    defaultBusinessId={businessId}
                    onCancel={() => setShowAdd(false)}
                    onSubmit={async (body) => {
                        const res = await api.post('/team/accounts', body);
                        setShowAdd(false);
                        setNotice(`${body.display_name} can now sign in with team code ${res.data.staff_code || data.staff_code}, username "${body.username}" and the password you set.`);
                        loadAccounts();
                    }}
                />
            </Modal>

            <Modal isOpen={!!accessFor} onClose={() => setAccessFor(null)} title={accessFor ? `Where ${accessFor.display_name} can work` : ''} size="small">
                {accessFor && (
                    <AccessForm
                        account={accessFor}
                        businesses={businesses}
                        onCancel={() => setAccessFor(null)}
                        onSubmit={async (body) => {
                            await api.put(`/team/accounts/${accessFor.id}`, body);
                            setNotice(`${accessFor.display_name}'s access was updated and they were signed out.`);
                            setAccessFor(null);
                            loadAccounts();
                        }}
                    />
                )}
            </Modal>

            <Modal isOpen={!!resetFor} onClose={() => setResetFor(null)} title={resetFor ? `New password for ${resetFor.display_name}` : ''} size="small">
                {resetFor && (
                    <FieldsForm
                        fields={passwordFields}
                        submitLabel="Set password"
                        onCancel={() => setResetFor(null)}
                        onSubmit={async (v) => {
                            checkPasswords(v);
                            await api.post(`/team/accounts/${resetFor.id}/password`, { password: v.password });
                            setNotice(`${resetFor.display_name}'s password was changed and they were signed out.`);
                            setResetFor(null);
                            loadAccounts();
                        }}
                    />
                )}
            </Modal>
        </div>
    );
};

export default TeamManager;
