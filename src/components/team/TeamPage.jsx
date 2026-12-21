import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import TeamManager from './TeamManager';

/** Owner screen reached from More: employee logins for business, farm and livestock. */
const TeamPage = () => {
    const navigate = useNavigate();
    return (
        <div>
            <header style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '14px 0 12px' }}>
                <button onClick={() => navigate('/more')} aria-label="Back" style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '18px', cursor: 'pointer' }}>
                    <FaArrowLeft />
                </button>
                <div>
                    <h1 style={{ fontSize: '18px' }}>Team</h1>
                    <p style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Employee logins for your business, farm and livestock</p>
                </div>
            </header>
            <TeamManager />
        </div>
    );
};

export default TeamPage;
