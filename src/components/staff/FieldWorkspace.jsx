import React, { useState } from 'react';
import BrandMark from '../shared/BrandMark';
import { FaTractor, FaSignOutAlt } from 'react-icons/fa';
import { GiCow } from 'react-icons/gi';
import { useAuth } from '../../context/AuthContext';
import StaffFarmPanel from './StaffFarmPanel';
import StaffLivestockPanel from './StaffLivestockPanel';

/** Home screen for employees who have no business access: just their farm and/or livestock entry screens. */
const FieldWorkspace = () => {
    const { user, logout } = useAuth();
    const m = user.modules || {};
    const tabs = [
        m.farm && { key: 'farm', label: 'Farm', icon: <FaTractor /> },
        m.livestock && { key: 'livestock', label: 'Livestock', icon: <GiCow /> }
    ].filter(Boolean);
    const [tab, setTab] = useState(tabs[0]?.key);

    return (
        <div>
            <header style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '14px 0 4px' }}>
                <BrandMark size={32} />
                <div style={{ flex: 1, minWidth: 0 }}>
                    <h1 style={{ fontSize: '18px' }}>MovyQ</h1>
                    <p className="role-banner"><span className="role-pill">Employee</span> {user?.name}</p>
                </div>
                <button onClick={logout} title="Log out" style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '18px', cursor: 'pointer' }}><FaSignOutAlt /></button>
            </header>
            {tabs.length > 1 && (
                <div className="pos-tabs" role="tablist">
                    {tabs.map((t) => (
                        <button key={t.key} role="tab" aria-selected={tab === t.key} className={`pos-tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>{t.icon} {t.label}</button>
                    ))}
                </div>
            )}
            {tab === 'farm' && <StaffFarmPanel />}
            {tab === 'livestock' && <StaffLivestockPanel />}
        </div>
    );
};

export default FieldWorkspace;
