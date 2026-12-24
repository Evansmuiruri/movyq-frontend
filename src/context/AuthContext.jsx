import React, { createContext, useState, useContext, useEffect } from 'react';
import { authAPI } from '../utils/api';
import { getInstallId } from '../utils/appTracker';
import { getToken, getUser, setToken, setUser, removeToken, removeUser } from '../utils/storage';

const AuthContext = createContext();

// Identifies this install to the server, so the owner can see and remove it in Settings.
const deviceInfo = async () => {
  const platform = window.Capacitor?.getPlatform?.() || 'web';
  return { device_id: await getInstallId(), device_name: platform === 'web' ? 'Web browser' : `${platform} app`, device_type: platform };
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUserState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const token = await getToken();
        const userData = await getUser();
        if (token && userData) setUserState(userData);
      } catch (err) { console.error('Failed to load user:', err); }
      finally { setLoading(false); }
    };
    loadUser();
  }, []);

  const register = async (name, email, password) => {
    setError(null); setLoading(true);
    try {
      const response = await authAPI.register({ name, email, password, ...(await deviceInfo()) });
      // Step 1 of sign-up: a code was emailed. The account is created once the code is confirmed.
      if (response.data.verification_required) {
        return { success: true, verificationRequired: true, email: response.data.email, resendAfter: response.data.resend_after_seconds };
      }
      const { user: userData, token } = response.data;
      await setToken(token); await setUser(userData);
      setUserState(userData);
      return { success: true, user: userData };
    } catch (err) {
      const message = err.response?.data?.error || 'Registration failed';
      setError(message);
      return { success: false, error: message };
    } finally { setLoading(false); }
  };

  // Step 2 of sign-up: confirm the emailed code, then the person is signed in.
  const verifyEmail = async (email, code, password) => {
    setError(null);
    try {
      const response = await authAPI.verifyEmail({ email, code, password });
      const { user: userData, token } = response.data;
      await setToken(token); await setUser(userData);
      setUserState(userData);
      return { success: true, user: userData };
    } catch (err) {
      const data = err.response?.data || {};
      return { success: false, error: data.error || 'Verification failed', restart: !!data.restart, expired: !!data.expired };
    }
  };

  const resendCode = async (email) => {
    try {
      const response = await authAPI.resendCode({ email });
      return { success: true, resendAfter: response.data.resend_after_seconds };
    } catch (err) {
      const data = err.response?.data || {};
      return { success: false, error: data.error || 'Could not send a new code', restart: !!data.restart, retryAfter: data.retry_after_seconds };
    }
  };

  const requestPasswordReset = async (email) => {
    try {
      const response = await authAPI.forgotPassword({ email });
      return { success: true, message: response.data.message };
    } catch (err) {
      const message = err.response?.data?.error || 'Could not request a password reset';
      return { success: false, error: message };
    }
  };

  const resetPassword = async (email, code, newPassword) => {
    try {
      const response = await authAPI.resetPassword({ email, code, new_password: newPassword });
      return { success: true, message: response.data.message };
    } catch (err) {
      const message = err.response?.data?.error || 'Could not reset your password';
      return { success: false, error: message };
    }
  };

  const login = async (email, password) => {
    setError(null); setLoading(true);
    try {
      const response = await authAPI.login({ email, password, ...(await deviceInfo()) });
      const { user: userData, token } = response.data;
      await setToken(token); await setUser(userData);
      setUserState(userData);
      return { success: true, user: userData };
    } catch (err) {
      const message = err.response?.data?.error || 'Login failed';
      setError(message);
      return { success: false, error: message };
    } finally { setLoading(false); }
  };

  // Employee accounts: business code + username + password
  const staffLogin = async (businessCode, username, password) => {
    setError(null); setLoading(true);
    try {
      const response = await authAPI.staffLogin({ business_code: businessCode, username, password });
      const { user: userData, token } = response.data;
      await setToken(token); await setUser(userData);
      setUserState(userData);
      return { success: true, user: userData };
    } catch (err) {
      const message = err.response?.data?.error || 'Login failed';
      setError(message);
      return { success: false, error: message };
    } finally { setLoading(false); }
  };

  const logout = async () => {
    await removeToken(); await removeUser();
    setUserState(null); setError(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, error, register, verifyEmail, resendCode, requestPasswordReset, resetPassword, login, staffLogin, logout, isAuthenticated: !!user, isStaff: user?.role === 'staff' }}>
      {children}
    </AuthContext.Provider>
  );
};