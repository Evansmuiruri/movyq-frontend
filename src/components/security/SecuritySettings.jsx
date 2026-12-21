import React, { useEffect, useState } from 'react';
import { FaShieldAlt } from 'react-icons/fa';
import Button from '../shared/Button';
import Input from '../shared/Input';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { LOCK_DELAYS, disablePin, enablePin, getLockState, isValidPin, pinLockSupported, setLockDelay, verifyPin } from '../../utils/pinLock';

/** "App lock" card for the Settings screen: turn the PIN on or off, change it, and choose when it is asked for. */
const SecuritySettings = () => {
    const { logout } = useAuth();
    const [signingOut, setSigningOut] = useState(false);
    const [signOutError, setSignOutError] = useState('');
    const [lock, setLock] = useState({ enabled: false, timeoutSec: 60 });
    const [mode, setMode] = useState('idle'); // idle | set | change | off
    const [form, setForm] = useState({ current: '', next: '', confirm: '' });
    const [error, setError] = useState('');
    const [done, setDone] = useState('');
    const [busy, setBusy] = useState(false);

    const refresh = () => getLockState().then(setLock);
    useEffect(() => { refresh(); }, []);

    const reset = () => { setMode('idle'); setForm({ current: '', next: '', confirm: '' }); setError(''); };
    const digits = (key) => (e) => setForm({ ...form, [key]: e.target.value.replace(/\D/g, '').slice(0, 6) });

    const submit = async (e) => {
        e.preventDefault();
        setError(''); setDone(''); setBusy(true);
        try {
            if (mode !== 'set') {
                const check = await verifyPin(form.current);
                if (!check.ok) throw new Error(check.retryInMs ? 'Too many wrong PINs. Wait a bit and try again.' : 'Current PIN is wrong');
            }
            if (mode === 'off') {
                await disablePin();
                setDone('App lock is off.');
            } else {
                if (!isValidPin(form.next)) throw new Error('PIN must be 4 to 6 digits');
                if (form.next !== form.confirm) throw new Error('The two PINs do not match');
                await enablePin(form.next, lock.timeoutSec);
                setDone(mode === 'set' ? 'App lock is on.' : 'PIN changed.');
            }
            reset();
            await refresh();
        } catch (err) {
            setError(err.message);
        } finally { setBusy(false); }
    };

    const signOutEverywhere = async () => {
        if (!window.confirm('Sign out of MovyQ on every phone, including this one? You will sign in again with your password.')) return;
        setSigningOut(true); setSignOutError('');
        try {
            await api.post('/security/sign-out-everywhere');
            await logout();
        } catch (err) {
            setSignOutError((err.response && err.response.data && err.response.data.error) || 'Could not sign out of all devices. Check your connection and try again.');
            setSigningOut(false);
        }
    };

    const changeDelay = async (e) => { await setLockDelay(Number(e.target.value)); refresh(); };

    return (
        <>
        <div className="card">
            <h3 style={{ fontSize: '14px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}><FaShieldAlt /> App lock</h3>
            {!pinLockSupported() ? (
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>App lock is not available on this device.</p>
            ) : (
                <>
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                        Ask for a PIN when you open MovyQ, so nobody can browse your records on an unlocked phone.
                    </p>
                    {done && <div style={{ fontSize: '13px', color: 'var(--success)', marginBottom: '10px' }}>{done}</div>}

                    {mode === 'idle' && !lock.enabled && <Button size="small" onClick={() => { setDone(''); setMode('set'); }}>Set a PIN</Button>}

                    {mode === 'idle' && lock.enabled && (
                        <div style={{ display: 'grid', gap: '10px' }}>
                            <label style={{ fontSize: '13px', display: 'grid', gap: '4px' }}>
                                Lock the app
                                <select className="input" value={lock.timeoutSec} onChange={changeDelay}>
                                    {LOCK_DELAYS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                                </select>
                            </label>
                            <div style={{ display: 'flex', gap: '8px' }}>
                                <Button size="small" variant="outline" onClick={() => { setDone(''); setMode('change'); }}>Change PIN</Button>
                                <Button size="small" variant="outline" onClick={() => { setDone(''); setMode('off'); }}>Turn off</Button>
                            </div>
                        </div>
                    )}

                    {mode !== 'idle' && (
                        <form onSubmit={submit}>
                            {mode !== 'set' && <Input label="Current PIN" type="password" inputMode="numeric" autoComplete="off" value={form.current} onChange={digits('current')} required />}
                            {mode !== 'off' && (
                                <>
                                    <Input label="New PIN (4 to 6 digits)" type="password" inputMode="numeric" autoComplete="off" value={form.next} onChange={digits('next')} required />
                                    <Input label="Confirm PIN" type="password" inputMode="numeric" autoComplete="off" value={form.confirm} onChange={digits('confirm')} required />
                                </>
                            )}
                            {error && <div style={{ fontSize: '13px', color: 'var(--danger)', marginBottom: '10px' }}>{error}</div>}
                            <div style={{ display: 'flex', gap: '8px' }}>
                                <Button type="submit" size="small" disabled={busy}>{busy ? 'Saving...' : 'Save'}</Button>
                                <Button size="small" variant="outline" onClick={reset}>Cancel</Button>
                            </div>
                        </form>
                    )}
                </>
            )}
        </div>

        <div className="card">
            <h3 style={{ fontSize: '14px', marginBottom: '8px' }}>Lost a phone or shared your password?</h3>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                This signs you out everywhere at once. Changing your password does the same.
            </p>
            {signOutError && <div style={{ fontSize: '13px', color: 'var(--danger)', marginBottom: '10px' }}>{signOutError}</div>}
            <Button size="small" variant="danger" onClick={signOutEverywhere} disabled={signingOut}>{signingOut ? 'Signing out...' : 'Sign out of all devices'}</Button>
        </div>
        </>
    );
};

export default SecuritySettings;
