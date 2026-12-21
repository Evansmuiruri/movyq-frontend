import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FaChartLine, FaFileAlt, FaCog, FaSignOutAlt, FaUserShield, FaUsers } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import BrandMark from '../shared/BrandMark';
import { APP_SLOGAN, APP_MEANING, APP_PHILOSOPHY } from '../../utils/constants';

const MorePage = () => {
    const navigate = useNavigate();
    const { user, logout } = useAuth();

    const items = [
        { path: '/analytics', label: 'Analytics', desc: 'Trends, forecasts & simulations', icon: <FaChartLine /> },
        { path: '/reports', label: 'Reports', desc: 'Profit/loss & expenditure reports', icon: <FaFileAlt /> },
        { path: '/team', label: 'Team', desc: 'Employee logins for business, farm & livestock', icon: <FaUsers /> },
        { path: '/settings', label: 'Settings', desc: 'Profile, security & preferences', icon: <FaCog /> },
    ];

    return (
        <div>
            <div style={{ padding: '16px 0', borderBottom: '1px solid var(--border-color)', marginBottom: '16px' }}>
                <h1 style={{ fontSize: '20px' }}>More</h1>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Signed in as {user?.name || user?.email}</p>
            </div>

            <div className="module-grid" style={{ marginBottom: '20px' }}>
                {items.map((item) => (
                    <div key={item.path} className="card module-card" onClick={() => navigate(item.path)}>
                        <div className="module-icon large">{item.icon}</div>
                        <h3>{item.label}</h3>
                        <p>{item.desc}</p>
                    </div>
                ))}
            </div>

            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }} onClick={() => navigate('/settings')}>
                <div className="module-icon"><FaUserShield /></div>
                <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '13px', fontWeight: '600' }}>Account & Devices</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Manage password, sessions & data</div>
                </div>
            </div>

            <div className="card" style={{ marginTop: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                    <BrandMark size={44} />
                    <div>
                        <div style={{ fontSize: '14px', fontWeight: '600' }}>About MovyQ</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{APP_SLOGAN}</div>
                    </div>
                </div>
                {APP_MEANING.map((m) => (
                    <div key={m.word} style={{ marginBottom: '8px' }}>
                        <div style={{ fontSize: '12px', fontWeight: '600' }}>{m.word}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{m.text}</div>
                    </div>
                ))}
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '10px', borderTop: '1px solid var(--border-color)', paddingTop: '10px' }}>{APP_PHILOSOPHY}</div>
            </div>

            <button
                onClick={logout}
                className="btn btn-danger"
                style={{ width: '100%', marginTop: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '12px' }}
            >
                <FaSignOutAlt /> Log out
            </button>
        </div>
    );
};

export default MorePage;
