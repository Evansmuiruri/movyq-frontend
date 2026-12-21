import React, { useState, useEffect } from 'react';
import BrandMark from '../shared/BrandMark';
import { APP_SLOGAN } from '../../utils/constants';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { register, verifyEmail, resendCode } = useAuth();
  const [step, setStep] = useState('details'); // 'details' then 'code'
  const [code, setCode] = useState('');
  const [info, setInfo] = useState('');
  const [wait, setWait] = useState(0);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) { setError('Passwords do not match'); return; }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) { setError('Password needs at least 8 characters, with a letter and a number'); return; }
    setLoading(true);
    const result = await register(name, email, password);
    if (result.success && result.verificationRequired) {
      setStep('code'); setCode(''); setInfo(`We sent a 6-digit code to ${result.email}. It works for 10 minutes.`);
      setWait(result.resendAfter || 60);
    } else if (result.success) navigate('/');
    else setError(result.error);
    setLoading(false);
  };

  // Resend button countdown
  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const backToDetails = (message = '') => { setStep('details'); setCode(''); setInfo(''); setError(message); };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(code)) { setError('Enter the 6-digit code from your email'); return; }
    setLoading(true);
    const result = await verifyEmail(email.trim().toLowerCase(), code, password);
    if (result.success) { navigate('/'); return; }
    if (result.restart) { backToDetails(result.error); setLoading(false); return; }
    setError(result.error);
    setLoading(false);
  };

  const handleResend = async () => {
    if (wait > 0) return;
    setError(''); setInfo('');
    const result = await resendCode(email.trim().toLowerCase());
    if (result.success) { setInfo('A new code is on its way. Check your inbox and spam folder.'); setCode(''); setWait(result.resendAfter || 60); }
    else if (result.restart) backToDetails(result.error);
    else { setError(result.error); if (result.retryAfter) setWait(result.retryAfter); }
  };

  return (
    <div className="app-container" style={{ paddingTop: '40px' }}>
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <BrandMark size={84} radius={20} style={{ margin: '0 auto 12px' }} />
        <h1 style={{ fontSize: '28px' }}>MovyQ</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: 1.5, maxWidth: '260px', margin: '4px auto 0' }}>{APP_SLOGAN}</p>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '20px' }}>{step === 'code' ? 'Check your email' : 'Create Account'}</h2>
        {info && step === 'code' && <div style={{ background: 'rgba(16,185,129,0.1)', color: 'var(--success, #10B981)', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '14px' }}>{info}</div>}
        {error && <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '14px' }}>{error}</div>}
        {step === 'code' ? (
          <form onSubmit={handleVerify}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Verification code</label>
              <input type="text" className="input" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={6}
                placeholder="123456" value={code} autoFocus
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                style={{ textAlign: 'center', fontSize: '24px', letterSpacing: '8px' }} required />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading || code.length !== 6}>{loading ? 'Verifying...' : 'Verify and Create Account'}</button>
            <div style={{ marginTop: '16px', textAlign: 'center', fontSize: '14px', color: 'var(--text-secondary)' }}>
              Did not get it?{' '}
              <button type="button" onClick={handleResend} disabled={wait > 0}
                style={{ background: 'none', border: 'none', padding: 0, color: wait > 0 ? 'var(--text-secondary)' : 'var(--secondary)', cursor: wait > 0 ? 'default' : 'pointer', fontSize: '14px' }}>
                {wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}
              </button>
            </div>
            <div style={{ marginTop: '8px', textAlign: 'center', fontSize: '14px' }}>
              <button type="button" onClick={() => backToDetails()}
                style={{ background: 'none', border: 'none', padding: 0, color: 'var(--secondary)', cursor: 'pointer', fontSize: '14px' }}>
                Use a different email
              </button>
            </div>
          </form>
        ) : (
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Full Name</label>
            <input type="text" className="input" placeholder="John Doe" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Email</label>
            <input type="email" className="input" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Password</label>
            <input type="password" className="input" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
          </div>
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Confirm Password</label>
            <input type="password" className="input" placeholder="••••••••" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Sending code...' : 'Sign Up'}</button>
        </form>
        )}
        <div style={{ marginTop: '16px', textAlign: 'center', fontSize: '14px', color: 'var(--text-secondary)' }}>
          Already have an account? <Link to="/login" style={{ color: 'var(--secondary)', textDecoration: 'none' }}>Log In</Link>
        </div>
      </div>
    </div>
  );
};

export default Register;