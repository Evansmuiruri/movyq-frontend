import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { FaSignOutAlt } from 'react-icons/fa';
import BrandMark from '../shared/BrandMark';

const Header = ({ title }) => {
    const { user, logout } = useAuth();
    
    return (
        <header style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '16px 0',
            borderBottom: '1px solid var(--border-color)',
            marginBottom: '16px'
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <BrandMark size={36} />
                <div>
                    <h1 style={{ fontSize: '20px' }}>{title || 'MovyQ'}</h1>
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                        Welcome back, {user?.name || 'User'}
                    </p>
                </div>
            </div>
            <button
                onClick={logout}
                style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    fontSize: '18px',
                    padding: '8px'
                }}
                title="Logout"
            >
                <FaSignOutAlt />
            </button>
        </header>
    );
};

export default Header;