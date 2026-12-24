import React, { useEffect, useState } from 'react';
import BrandMark from '../shared/BrandMark';
import { APP_SLOGAN } from '../../utils/constants';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const ResetPassword = () => {
  const { requestPasswordReset, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState('email');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const timer = setTimeout(() => setWait((remaining) => remaining - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const handleRequest = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    const result = await requestPasswordReset(email.trim().toLowerCase());
    setLoading(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    setStep('code');
    setInfo(result.message || 'If an account exists for this email, a reset code has been sent.');
    setWait(60);
  };

  const handleReset = async (event) => {
    event.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('Password needs at least 8 characters, with a letter and a number');
      return;
    }
    setLoading(true);
    const result = await resetPassword(email.trim().toLowerCase(), code, password);
    setLoading(false);
    if (result.success) {
      setStep('done');
      setInfo(result.message);
    } else {
      setError(result.error);
    }
  };

  const handleResend = async () => {
    if (wait > 0 || loading) return;
    setError('');
    setLoading(true);
    const result = await requestPasswordReset(email.trim().toLowerCase());
    setLoading(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    setInfo(result.message || 'If an account exists for this email, a reset code has been sent.');
    setCode('');
    setWait(60);
  };

  return (
    <div className="app-container" style={{ paddingTop: '40px' }}>
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <BrandMark size={84} radius={20} style={{ margin: '0 auto 12px' }} />
        <h1 style={{ fontSize: '28px' }}>MovyQ</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: 1.5, maxWidth: '260px', margin: '4px auto 0' }}>{APP_SLOGAN}</p>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '20px' }}>Reset password</h2>
        {info && <div role="status" style={{ background: 'rgba(16,185,129,0.1)', color: 'var(--success, #10B981)', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '14px' }}>{info}</div>}
        {error && <div role="alert" style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '14px' }}>{error}</div>}
        {step === 'email' && (
          <form onSubmit={handleRequest}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Email</label>
              <input type="email" className="input" autoComplete="email" placeholder="you@example.com" value={email}
                onChange={(event) => setEmail(event.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Sending code...' : 'Send reset code'}</button>
          </form>
        )}
        {step === 'code' && (
          <form onSubmit={handleReset}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>6-digit reset code</label>
              <input type="text" className="input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="123456"
                value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                style={{ textAlign: 'center', fontSize: '24px', letterSpacing: '8px' }} required />
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>New password</label>
              <input type="password" className="input" autoComplete="new-password" minLength={8} value={password}
                onChange={(event) => setPassword(event.target.value)} required />
            </div>
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Confirm new password</label>
              <input type="password" className="input" autoComplete="new-password" minLength={8} value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading || code.length !== 6}>
              {loading ? 'Updating password...' : 'Reset password'}
            </button>
            <div style={{ marginTop: '16px', textAlign: 'center', fontSize: '14px', color: 'var(--text-secondary)' }}>
              {wait > 0 ? `Send another code in ${wait}s` : (
                <button type="button" onClick={handleResend} disabled={loading}
                  style={{ background: 'none', border: 'none', padding: 0, color: 'var(--secondary)', cursor: 'pointer', fontSize: '14px' }}>
                  Send another code
                </button>
              )}
              {' · '}
              <button type="button" onClick={() => { setStep('email'); setError(''); setInfo(''); }}
                style={{ background: 'none', border: 'none', padding: 0, color: 'var(--secondary)', cursor: 'pointer', fontSize: '14px' }}>
                Change email
              </button>
            </div>
          </form>
        )}
        {step === 'done' && <Link to="/login" className="btn btn-primary">Back to login</Link>}
        {step !== 'done' && (
          <div style={{ marginTop: '16px', textAlign: 'center', fontSize: '14px', color: 'var(--text-secondary)' }}>
            Remembered your password? <Link to="/login" style={{ color: 'var(--secondary)', textDecoration: 'none' }}>Log in</Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResetPassword;
