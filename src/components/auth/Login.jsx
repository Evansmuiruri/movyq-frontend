import React, { useState } from 'react';
import BrandMark from '../shared/BrandMark';
import { APP_SLOGAN } from '../../utils/constants';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Login = () => {
  const [mode, setMode] = useState('owner'); // 'owner' | 'employee'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessCode, setBusinessCode] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login, staffLogin } = useAuth();
  const navigate = useNavigate();

  const switchMode = (next) => { setMode(next); setError(''); setPassword(''); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    if (mode === 'owner') {
      const result = await login(email, password);
      if (result.success) navigate('/');
      else setError(result.error);
    } else {
      const result = await staffLogin(businessCode, username, password);
      if (result.success) navigate(result.user.modules?.business && result.user.business_id ? `/business/${result.user.business_id}` : '/field');
      else setError(result.error);
    }
    setLoading(false);
  };

  const tabStyle = (active) => ({
    flex: 1, padding: '10px', cursor: 'pointer', fontSize: '14px', fontWeight: 600, borderRadius: '8px',
    border: active ? '2px solid var(--secondary)' : '1px solid var(--border-color)',
    background: active ? 'rgba(59,130,246,0.1)' : 'transparent',
    color: active ? 'var(--secondary)' : 'var(--text-secondary)'
  });

  return (
    <div className="app-container" style={{ paddingTop: '40px' }}>
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <BrandMark size={84} radius={20} style={{ margin: '0 auto 12px' }} />
        <h1 style={{ fontSize: '28px' }}>MovyQ</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: 1.5, maxWidth: '260px', margin: '4px auto 0' }}>{APP_SLOGAN}</p>
      </div>
      <div className="card">
        <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }} role="tablist">
          <button type="button" role="tab" aria-selected={mode === 'owner'} style={tabStyle(mode === 'owner')} onClick={() => switchMode('owner')}>Owner</button>
          <button type="button" role="tab" aria-selected={mode === 'employee'} style={tabStyle(mode === 'employee')} onClick={() => switchMode('employee')}>Employee</button>
        </div>
        <h2 style={{ marginBottom: '20px' }}>{mode === 'owner' ? 'Welcome Back' : 'Employee sign in'}</h2>
        {error && <div role="alert" style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '14px' }}>{error}</div>}
        <form onSubmit={handleSubmit}>
          {mode === 'owner' ? (
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Email</label>
              <input type="email" className="input" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
          ) : (
            <>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Team code</label>
                <input className="input" placeholder="e.g. K7M2XQ" value={businessCode} onChange={(e) => setBusinessCode(e.target.value.toUpperCase())}
                  autoCapitalize="characters" autoComplete="off" maxLength={12} required style={{ letterSpacing: '2px', fontFamily: 'var(--font-mono)' }} />
                <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>Ask the owner for the team code.</p>
              </div>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Username</label>
                <input className="input" placeholder="your username" value={username} onChange={(e) => setUsername(e.target.value)}
                  autoCapitalize="none" autoComplete="username" required />
              </div>
            </>
          )}
          <div style={{ marginBottom: mode === 'owner' ? '8px' : '24px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Password</label>
            <input type="password" className="input" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6}
              autoComplete={mode === 'owner' ? 'current-password' : 'current-password'} />
          </div>
          {mode === 'owner' && (
            <div style={{ marginBottom: '24px', textAlign: 'right', fontSize: '14px' }}>
              <Link to="/reset-password" style={{ color: 'var(--secondary)', textDecoration: 'none' }}>Forgot password?</Link>
            </div>
          )}
          <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Logging in...' : 'Log In'}</button>
        </form>
        {mode === 'owner' && (
          <div style={{ marginTop: '16px', textAlign: 'center', fontSize: '14px', color: 'var(--text-secondary)' }}>
            Don't have an account? <Link to="/register" style={{ color: 'var(--secondary)', textDecoration: 'none' }}>Sign Up</Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;
