import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { FaHome, FaChartBar, FaTractor, FaEllipsisH } from 'react-icons/fa';
import { GiCow } from 'react-icons/gi';

const BottomNav = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const navItems = [
        { path: '/', label: 'Home', icon: <FaHome /> },
        { path: '/business', label: 'Business', icon: <FaChartBar /> },
        { path: '/agriculture', label: 'Farm', icon: <FaTractor /> },
        { path: '/dairy', label: 'Livestock', icon: <GiCow /> },
        { path: '/more', label: 'More', icon: <FaEllipsisH /> },
    ];

    const isActive = (path) => {
        if (path === '/more') {
            return ['/more', '/analytics', '/reports', '/settings', '/team'].includes(location.pathname);
        }
        if (path === '/business') return location.pathname.startsWith('/business');
        if (path === '/dairy') return ['/dairy', '/livestock'].includes(location.pathname);
        return location.pathname === path;
    };

    return (
        <nav className="bottom-nav">
            {navItems.map((item) => (
                <button
                    key={item.path}
                    className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
                    onClick={() => navigate(item.path)}
                >
                    {item.icon}
                    <span>{item.label}</span>
                </button>
            ))}
        </nav>
    );
};

export default BottomNav;