import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import ResetPassword from './components/auth/ResetPassword';
import Dashboard from './components/dashboard/Dashboard';

// Future module pages (placeholders)
// import BusinessDashboard from './components/business/BusinessDashboard';
// import AgricultureDashboard from './components/agriculture/AgricultureDashboard';
// import DairyDashboard from './components/dairy/DairyDashboard';

const ProtectedRoute = ({ children }) => {
    const { isAuthenticated, loading } = useAuth();
    
    if (loading) {
        return (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
                <div className="spinner" />
            </div>
        );
    }
    
    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }
    
    return children;
};

const AppRoutes = () => {
    return (
        <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            
            <Route path="/" element={
                <ProtectedRoute>
                    <Dashboard />
                </ProtectedRoute>
            } />
            
            {/* Future module routes */}
            {/* <Route path="/business" element={
                <ProtectedRoute>
                    <BusinessDashboard />
                </ProtectedRoute>
            } /> */}
            
            {/* <Route path="/agriculture" element={
                <ProtectedRoute>
                    <AgricultureDashboard />
                </ProtectedRoute>
            } /> */}
            
            {/* <Route path="/dairy" element={
                <ProtectedRoute>
                    <DairyDashboard />
                </ProtectedRoute>
            } /> */}
            
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
};

export default AppRoutes;