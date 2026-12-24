import React, { createContext, useState, useContext, useEffect } from 'react';
import api, { authAPI } from '../utils/api';
import { getInstallId } from '../utils/appTracker';
import { getToken, getUser, setToken, setUser, removeToken, removeUser } from '../utils/storage';
import { supabase, supabaseEnabled } from '../utils/supabase';

const AuthContext = createContext();

// Identifies this install to the server, so the owner can see and remove it in Settings.
const deviceInfo = async () => {
  const platform = window.Capacitor?.getPlatform?.() || 'web';
  return { device_id: await getInstallId(), device_name: platform === 'web' ? 'Web browser' : `${platform} app`, device_type: platform };
};

const loadOwnerProfile = async (session) => {
  await setToken(session.access_token);
  try {
    const response = await api.get('/auth/me');
    await setUser(response.data.user);
    try {
      await api.post('/settings/devices', await deviceInfo());
    } catch (deviceError) {
      console.error('Could not register this device:', deviceError);
    }
    return response.data.user;
  } catch (error) {
    await supabase.auth.signOut({ scope: 'local' });
    await removeToken();
    await removeUser();
    throw error;
  }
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
    let mounted = true;
    const loadUser = async () => {
      try {
        const [token, cachedUser] = await Promise.all([getToken(), getUser()]);
        if (supabaseEnabled) {
          if (cachedUser?.role === 'staff' && token) {
            const response = await api.get('/staff/me');
            const staffUser = {
              id: response.data.staff.id,
              name: response.data.staff.name,
              role: 'staff',
              employee_id: response.data.staff.employee_id,
              business_id: response.data.business?.id || null,
              business_name: response.data.business?.name || null,
              modules: response.data.modules,
            };
            await setUser(staffUser);
            if (mounted) setUserState(staffUser);
            return;
          }
          const { data, error: sessionError } = await supabase.auth.getSession();
          if (sessionError) throw sessionError;
          if (data.session) {
            const userData = await loadOwnerProfile(data.session);
            if (mounted) setUserState(userData);
          } else {
            await removeToken();
            await removeUser();
          }
        } else if (token && cachedUser) {
          if (mounted) setUserState(cachedUser);
        }
      } catch (err) {
        console.error('Failed to load user:', err);
        await removeToken();
        await removeUser();
        if (mounted) setUserState(null);
      }
      finally { if (mounted) setLoading(false); }
    };
    loadUser();
    let subscription;
    if (supabaseEnabled) {
      ({ data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
        if (session?.access_token) {
          void setToken(session.access_token);
        } else if (event === 'SIGNED_OUT') {
          void Promise.all([removeToken(), removeUser()]);
          setUserState((current) => current?.role === 'staff' ? current : null);
        }
      }));
    }
    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  const register = async (name, email, password) => {
    setError(null); setLoading(true);
    try {
      if (supabaseEnabled) {
        const normalizedEmail = email.trim().toLowerCase();
        const { data, error: signupError } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: { data: { name: name.trim() } },
        });
        if (signupError) throw signupError;
        if (!data.user || data.user.identities?.length === 0) {
          throw new Error('Could not create an account with that email.');
        }
        if (data.session) {
          const userData = await loadOwnerProfile(data.session);
          setUserState(userData);
          return { success: true, user: userData };
        }
        return {
          success: true,
          verificationRequired: true,
          email: normalizedEmail,
          resendAfter: 60,
        };
      }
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
      const message = err.response?.data?.error || err.message || 'Registration failed';
      setError(message);
      return { success: false, error: message };
    } finally { setLoading(false); }
  };

  // Step 2 of sign-up: confirm the emailed code, then the person is signed in.
  const verifyEmail = async (email, code, password) => {
    setError(null);
    try {
      if (supabaseEnabled) {
        const { data, error: verifyError } = await supabase.auth.verifyOtp({
          email,
          token: code,
          type: 'signup',
        });
        if (verifyError) throw verifyError;
        if (!data.session) throw new Error('Verification did not create a session.');
        const userData = await loadOwnerProfile(data.session);
        setUserState(userData);
        return { success: true, user: userData };
      }
      const response = await authAPI.verifyEmail({ email, code, password });
      const { user: userData, token } = response.data;
      await setToken(token); await setUser(userData);
      setUserState(userData);
      return { success: true, user: userData };
    } catch (err) {
      const data = err.response?.data || {};
      return { success: false, error: data.error || err.message || 'Verification failed', restart: !!data.restart, expired: !!data.expired };
    }
  };

  const resendCode = async (email) => {
    try {
      if (supabaseEnabled) {
        const { error } = await supabase.auth.resend({ type: 'signup', email });
        if (error) throw error;
        return { success: true, resendAfter: 60 };
      }
      const response = await authAPI.resendCode({ email });
      return { success: true, resendAfter: response.data.resend_after_seconds };
    } catch (err) {
      const data = err.response?.data || {};
      return { success: false, error: data.error || err.message || 'Could not send a new code', restart: !!data.restart, retryAfter: data.retry_after_seconds };
    }
  };

  const requestPasswordReset = async (email) => {
    try {
      if (supabaseEnabled) {
        const { error } = await supabase.auth.resetPasswordForEmail(email);
        if (error) throw error;
        return {
          success: true,
          message: 'If an account exists for this email, a reset code has been sent.',
        };
      }
      const response = await authAPI.forgotPassword({ email });
      return { success: true, message: response.data.message };
    } catch (err) {
      const message = err.response?.data?.error || err.message || 'Could not request a password reset';
      return { success: false, error: message };
    }
  };

  const resetPassword = async (email, code, newPassword) => {
    try {
      if (supabaseEnabled) {
        const { data, error: verifyError } = await supabase.auth.verifyOtp({
          email,
          token: code,
          type: 'recovery',
        });
        if (verifyError) throw verifyError;
        if (!data.session) throw new Error('The reset code did not create a session.');
        const { error: updateError } = await supabase.auth.updateUser({
          password: newPassword,
        });
        if (updateError) throw updateError;
        const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
        if (signOutError) console.error('Could not clear recovery session:', signOutError);
        await removeToken();
        await removeUser();
        setUserState(null);
        return { success: true, message: 'Password reset successfully. Please log in.' };
      }
      const response = await authAPI.resetPassword({ email, code, new_password: newPassword });
      return { success: true, message: response.data.message };
    } catch (err) {
      const message = err.response?.data?.error || err.message || 'Could not reset your password';
      return { success: false, error: message };
    }
  };

  const login = async (email, password) => {
    setError(null); setLoading(true);
    try {
      if (supabaseEnabled) {
        const { data, error: loginError } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });
        if (loginError) throw loginError;
        if (!data.session) throw new Error('Sign-in did not create a session.');
        const userData = await loadOwnerProfile(data.session);
        setUserState(userData);
        return { success: true, user: userData };
      }
      const response = await authAPI.login({ email, password, ...(await deviceInfo()) });
      const { user: userData, token } = response.data;
      await setToken(token); await setUser(userData);
      setUserState(userData);
      return { success: true, user: userData };
    } catch (err) {
      const message = err.response?.data?.error || err.message || 'Login failed';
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
    if (supabaseEnabled) {
      const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
      if (signOutError) console.error('Supabase sign-out failed:', signOutError);
    }
    await removeToken(); await removeUser();
    setUserState(null); setError(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, error, register, verifyEmail, resendCode, requestPasswordReset, resetPassword, login, staffLogin, logout, isAuthenticated: !!user, isStaff: user?.role === 'staff' }}>
      {children}
    </AuthContext.Provider>
  );
};