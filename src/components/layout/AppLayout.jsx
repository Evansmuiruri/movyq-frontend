import React from 'react';
import { useLocation } from 'react-router-dom';
import BottomNav from './BottomNav';
import { IS_BUSINESS_STANDALONE } from '../../utils/constants';
import { useAuth } from '../../context/AuthContext';

const AppLayout = ({ children }) => {
    const location = useLocation();
    const { isStaff } = useAuth();
    // The POS workspace needs more room than the phone-width layout the other screens use
    const wide = /^\/business\/\d+/.test(location.pathname);

    return (
        <>
            <div className={`app-container${wide ? ' wide' : ''}`}>
                {children}
            </div>
            {!IS_BUSINESS_STANDALONE && !isStaff && <BottomNav />}
        </>
    );
};

export default AppLayout;
