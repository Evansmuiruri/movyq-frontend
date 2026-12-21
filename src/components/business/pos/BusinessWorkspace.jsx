import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FaTractor, FaArrowLeft, FaCashRegister, FaBoxes, FaUsers, FaTruck, FaUserTie, FaMoneyBillWave, FaChartBar, FaCodeBranch, FaWallet, FaSignOutAlt, FaUserShield, FaReceipt } from 'react-icons/fa';
import api from '../../../utils/api';
import { useAuth } from '../../../context/AuthContext';
import { IS_BUSINESS_STANDALONE } from '../../../utils/constants';
import { bizApi, errMsg } from './bizApi';
import { Loading, ErrorBanner } from './ui';
import SellTab from './SellTab';
import InventoryTab from './InventoryTab';
import CustomersTab from './CustomersTab';
import SuppliersTab from './SuppliersTab';
import EmployeesTab from './EmployeesTab';
import PaymentsTab from './PaymentsTab';
import ReportsTab from './ReportsTab';
import BranchesTab from './BranchesTab';
import StaffTab from './StaffTab';
import StaffExpenses from './StaffExpenses';
import StaffFarmPanel from '../../staff/StaffFarmPanel';
import StaffLivestockPanel from '../../staff/StaffLivestockPanel';
import { GiCow } from 'react-icons/gi';
import BusinessDashboard from '../BusinessDashboard';

const TABS = [
    { key: 'sell', label: 'Sell', icon: <FaCashRegister /> },
    { key: 'inventory', label: 'Inventory', icon: <FaBoxes /> },
    { key: 'customers', label: 'Customers', icon: <FaUsers /> },
    { key: 'suppliers', label: 'Suppliers', icon: <FaTruck /> },
    { key: 'employees', label: 'Employees', icon: <FaUserTie /> },
    { key: 'payments', label: 'Payments', icon: <FaMoneyBillWave /> },
    { key: 'reports', label: 'Reports', icon: <FaChartBar /> },
    { key: 'branches', label: 'Branches', icon: <FaCodeBranch /> },
    { key: 'finance', label: 'Expenses', icon: <FaWallet /> },
    { key: 'staff', label: 'Staff', icon: <FaUserShield /> }
];

// Employee accounts get the till and expense entry only (the server enforces this too)
const STAFF_TABS = [
    { key: 'sell', label: 'Sell', icon: <FaCashRegister /> },
    { key: 'expenses', label: 'Expenses', icon: <FaReceipt /> }
];
// Added for employees the owner also let into the farm or livestock sections
const STAFF_FARM_TAB = { key: 'farm', label: 'Farm', icon: <FaTractor /> };
const STAFF_LIVESTOCK_TAB = { key: 'livestock', label: 'Livestock', icon: <GiCow /> };

const BusinessWorkspace = () => {
    const { id } = useParams();
    const businessId = Number(id);
    const navigate = useNavigate();
    const { logout, user, isStaff } = useAuth();
    const bapi = useMemo(() => bizApi(businessId), [businessId]);

    const [business, setBusiness] = useState(null);
    const [policy, setPolicy] = useState({ can_discount: false });
    const [branches, setBranches] = useState([]);
    const [branchId, setBranchId] = useState(null);
    const [tab, setTab] = useState('sell');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const loadBranches = useCallback(async () => {
        const data = await bapi.get('/branches');
        const list = data.branches || [];
        setBranches(list);
        setBranchId((current) => {
            if (current && list.some((b) => b.id === current && b.is_active)) return current;
            return (list.find((b) => b.is_main && b.is_active) || list.find((b) => b.is_active) || list[0])?.id || null;
        });
    }, [bapi]);

    useEffect(() => {
        let alive = true;
        setLoading(true);
        // Employees cannot list businesses; they ask who they are and which business they work in
        const loadBusiness = isStaff
            ? api.get('/staff/me').then((res) => {
                setPolicy(res.data.policy || { can_discount: false });
                return res.data.business && res.data.business.id === businessId ? res.data.business : null;
            })
            : api.get('/business').then((res) => (res.data.businesses || []).find((b) => b.id === businessId) || null);

        Promise.all([loadBusiness, loadBranches()])
            .then(([found]) => {
                if (!alive) return;
                if (!found) setError('Business not found');
                setBusiness(found || null);
            })
            .catch((err) => alive && setError(errMsg(err, 'Failed to open this business')))
            .finally(() => alive && setLoading(false));
        return () => { alive = false; };
    }, [businessId, loadBranches, isStaff]);

    if (loading) return <Loading label="Opening business..." />;
    if (!business) {
        return (
            <div style={{ paddingTop: '24px' }}>
                <ErrorBanner message={error || 'Business not found'} />
                <button className="btn btn-outline" onClick={() => navigate('/business')}>Back to businesses</button>
            </div>
        );
    }

    const activeBranches = branches.filter((b) => b.is_active);
    const shared = { businessId, business, branches, branchId };

    return (
        <div>
            <header style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '14px 0 4px' }}>
                {!IS_BUSINESS_STANDALONE && !isStaff && (
                    <button onClick={() => navigate('/business')} aria-label="Back" hidden={isStaff} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '18px', cursor: 'pointer' }}>
                        <FaArrowLeft />
                    </button>
                )}
                {IS_BUSINESS_STANDALONE && !isStaff && (
                    <button onClick={() => navigate('/business')} aria-label="All businesses" style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '18px', cursor: 'pointer' }}>
                        <FaArrowLeft />
                    </button>
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                    <h1 style={{ fontSize: '18px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{business.name}</h1>
                    {isStaff ? (
                        <p className="role-banner"><span className="role-pill">Employee</span> {user?.name}</p>
                    ) : (
                        <p style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{business.type || 'Business'}</p>
                    )}
                </div>
                {activeBranches.length > 1 && (
                    <select className="input" style={{ appearance: 'auto', width: 'auto', maxWidth: '45%', padding: '8px 10px', fontSize: '13px' }}
                        value={branchId || ''} onChange={(e) => setBranchId(Number(e.target.value))} aria-label="Branch">
                        {activeBranches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                )}
                {(IS_BUSINESS_STANDALONE || isStaff) && (
                    <button onClick={logout} title="Log out" style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '18px', cursor: 'pointer' }}><FaSignOutAlt /></button>
                )}
            </header>

            <div className="pos-tabs" role="tablist">
                {(isStaff ? [...STAFF_TABS, ...(user?.modules?.farm ? [STAFF_FARM_TAB] : []), ...(user?.modules?.livestock ? [STAFF_LIVESTOCK_TAB] : [])] : TABS).map((t) => (
                    <button key={t.key} role="tab" aria-selected={tab === t.key} className={`pos-tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
                        {t.icon} {t.label}
                    </button>
                ))}
            </div>

            <ErrorBanner message={error} onClose={() => setError('')} />

            {!branchId ? (
                <ErrorBanner message="This business has no active branch. Activate one in the Branches tab." />
            ) : null}

            {tab === 'sell' && branchId && <SellTab key={`sell-${branchId}`} {...shared} staff={isStaff} canDiscount={policy.can_discount} />}
            {isStaff && tab === 'expenses' && <StaffExpenses businessId={businessId} />}
            {isStaff && tab === 'farm' && user?.modules?.farm && <StaffFarmPanel />}
            {isStaff && tab === 'livestock' && user?.modules?.livestock && <StaffLivestockPanel />}
            {/* Everything below is owner-only; employees never get these tabs and the server refuses them anyway */}
            {!isStaff && tab === 'inventory' && branchId && <InventoryTab key={`inv-${branchId}`} {...shared} />}
            {!isStaff && tab === 'customers' && <CustomersTab {...shared} />}
            {!isStaff && tab === 'suppliers' && branchId && <SuppliersTab {...shared} />}
            {!isStaff && tab === 'employees' && <EmployeesTab {...shared} />}
            {!isStaff && tab === 'payments' && <PaymentsTab {...shared} />}
            {!isStaff && tab === 'reports' && <ReportsTab {...shared} />}
            {!isStaff && tab === 'branches' && <BranchesTab api={bapi} branches={branches} branchId={branchId} onSelect={setBranchId} onChanged={() => loadBranches().catch((e) => setError(errMsg(e)))} />}
            {!isStaff && tab === 'finance' && <BusinessDashboard businessId={businessId} />}
            {!isStaff && tab === 'staff' && <StaffTab businessId={businessId} branches={branches} />}
        </div>
    );
};

export default BusinessWorkspace;
