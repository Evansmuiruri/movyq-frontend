import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { TransactionProvider } from './context/TransactionContext';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import Dashboard from './components/dashboard/Dashboard';
import AppLayout from './components/layout/AppLayout';
import BusinessList from './components/business/BusinessList';
import BusinessWorkspace from './components/business/pos/BusinessWorkspace';
import { IS_BUSINESS_STANDALONE } from './utils/constants';
import FarmList from './components/agriculture/FarmList';
import AnimalList from './components/dairy/AnimalList';
import AnalyticsPage from './components/analytics/AnalyticsPage';
import ReportsPage from './components/reports/ReportsPage';
import SettingsPage from './components/settings/SettingsPage';
import MorePage from './components/layout/MorePage';
import TeamPage from './components/team/TeamPage';
import FieldWorkspace from './components/staff/FieldWorkspace';
import UpdatePrompt from './components/layout/UpdatePrompt';
import AppLock from './components/security/AppLock';
import './styles/index.css';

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

// Employee accounts only ever see the sections the owner gave them: the business till and expenses,
// and/or the farm and livestock entry screens
function StaffRoutes({ user }) {
  const hasBusiness = !!(user.modules?.business && user.business_id);
  return (
    <AppLayout>
      <Routes>
        {hasBusiness && <Route path="/business/:id" element={<BusinessWorkspace />} />}
        <Route path="/field" element={<FieldWorkspace />} />
        <Route path="*" element={<Navigate to={hasBusiness ? `/business/${user.business_id}` : '/field'} replace />} />
      </Routes>
    </AppLayout>
  );
}

function AppContent() {
  const { user, isStaff } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route
        path="/*"
        element={
          <ProtectedRoute>
            {isStaff ? <StaffRoutes user={user} /> : (
            <TransactionProvider>
              <AppLayout>
                {IS_BUSINESS_STANDALONE ? (
                  // Standalone POS build: only the business workspace and settings are reachable
                  <Routes>
                    <Route path="/business" element={<BusinessList />} />
                    <Route path="/business/:id" element={<BusinessWorkspace />} />
                    <Route path="/settings" element={<SettingsPage />} />
                    <Route path="*" element={<Navigate to="/business" replace />} />
                  </Routes>
                ) : (
                  <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/business" element={<BusinessList />} />
                    <Route path="/business/:id" element={<BusinessWorkspace />} />
                    <Route path="/agriculture" element={<FarmList />} />
                    <Route path="/dairy" element={<AnimalList />} />
                    <Route path="/livestock" element={<AnimalList />} />
                    <Route path="/analytics" element={<AnalyticsPage />} />
                    <Route path="/reports" element={<ReportsPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                    <Route path="/more" element={<MorePage />} />
                    <Route path="/team" element={<TeamPage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                )}
              </AppLayout>
            </TransactionProvider>
            )}
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <UpdatePrompt />
        <AppLock />
        <AppContent />
      </AuthProvider>
    </Router>
  );
}

export default App;