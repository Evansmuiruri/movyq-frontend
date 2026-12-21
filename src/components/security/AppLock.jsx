import React, { useCallback, useEffect, useRef, useState } from 'react';
import BrandMark from '../shared/BrandMark';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { useAuth } from '../../context/AuthContext';
import { getLockState, verifyPin, disablePin } from '../../utils/pinLock';

/**
 * Full screen PIN screen. Shows when the app opens, and when it comes back after being in the background longer
 * than the delay chosen in Settings > App lock. Does nothing unless a PIN has been set.
 */
const AppLock = () => {
    const { isAuthenticated, loading, logout } = useAuth();
    const [checking, setChecking] = useState(true);
    const [locked, setLocked] = useState(false);
    const [lock, setLock] = useState({ enabled: false, timeoutSec: 60, length: 4 });
    const [pin, setPin] = useState('');
    const [message, setMessage] = useState('');
    const [waitMs, setWaitMs] = useState(0);
    const [busy, setBusy] = useState(false);
    const hiddenAt = useRef(null);

    // App just opened: lock straight away if a PIN is set.
    useEffect(() => {
        let alive = true;
        getLockState().then((s) => { if (!alive) return; setLock(s); setLocked(s.enabled); setChecking(false); });
        return () => { alive = false; };
    }, []);

    // A PIN only makes sense for a signed-in person. After sign-out, or an expired session, drop it.
    useEffect(() => {
        if (!loading && !isAuthenticated) { disablePin(); setLocked(false); setPin(''); setMessage(''); }
    }, [loading, isAuthenticated]);

    const onHidden = useCallback(() => { if (hiddenAt.current === null) hiddenAt.current = Date.now(); }, []);
    const onVisible = useCallback(async () => {
        const left = hiddenAt.current;
        hiddenAt.current = null;
        if (left === null) return;
        const s = await getLockState();
        setLock(s);
        if (s.enabled && Date.now() - left >= s.timeoutSec * 1000) { setPin(''); setMessage(''); setLocked(true); }
    }, []);

    useEffect(() => {
        let listener = null;
        if (Capacitor.isNativePlatform()) {
            CapApp.addListener('appStateChange', ({ isActive }) => (isActive ? onVisible() : onHidden()))
                .then((h) => { listener = h; }).catch(() => {});
        }
        const vis = () => (document.hidden ? onHidden() : onVisible());
        document.addEventListener('visibilitychange', vis);
        return () => { document.removeEventListener('visibilitychange', vis); if (listener) listener.remove(); };
    }, [onHidden, onVisible]);

    // Countdown while waiting after too many wrong PINs
    useEffect(() => {
        if (waitMs <= 0) return undefined;
        const t = setTimeout(() => setWaitMs((w) => Math.max(0, w - 1000)), 1000);
        return () => clearTimeout(t);
    }, [waitMs]);

    const submit = useCallback(async (value) => {
        setBusy(true);
        const result = await verifyPin(value);
        setBusy(false);
        setPin('');
        if (result.ok) { setLocked(false); setMessage(''); setWaitMs(0); return; }
        if (result.retryInMs > 0) {
            setWaitMs(result.retryInMs);
            setMessage('Too many wrong PINs.');
        } else {
            setMessage(`Wrong PIN. ${result.triesLeft} ${result.triesLeft === 1 ? 'try' : 'tries'} left before a wait.`);
        }
    }, []);

    const press = (digit) => {
        if (busy || waitMs > 0) return;
        const next = (pin + digit).slice(0, lock.length);
        setPin(next);
        if (next.length === lock.length) submit(next);
    };

    const forgot = async () => {
        if (window.confirm('Sign out and use your account password instead? You can set a new PIN afterwards in Settings.')) {
            await disablePin();
            setLocked(false);
            logout();
        }
    };

    if (checking) return <div style={cover} aria-hidden="true" />;
    if (!locked || !isAuthenticated) return null;

    const waitSeconds = Math.ceil(waitMs / 1000);
    return (
        <div style={cover} role="dialog" aria-modal="true" aria-label="App locked">
            <div style={{ width: '100%', maxWidth: 320, textAlign: 'center' }}>
                <BrandMark size={64} radius={16} style={{ margin: '0 auto 12px' }} />
                <h2 style={{ fontFamily: 'var(--font-heading)', marginBottom: 6 }}>MovyQ is locked</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 18 }}>Enter your PIN to continue</p>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginBottom: 14 }} aria-label={`${pin.length} of ${lock.length} digits entered`}>
                    {Array.from({ length: lock.length }, (_, i) => (
                        <span key={i} style={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid var(--primary, #14573a)', background: i < pin.length ? 'var(--primary, #14573a)' : 'transparent' }} />
                    ))}
                </div>
                <div style={{ minHeight: 20, fontSize: 13, color: 'var(--danger)', marginBottom: 10 }} role="alert">
                    {waitSeconds > 0 ? `${message} Try again in ${waitSeconds >= 60 ? `${Math.ceil(waitSeconds / 60)} min` : `${waitSeconds} s`}.` : message}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                        <button key={d} type="button" style={key} onClick={() => press(d)} disabled={waitMs > 0}>{d}</button>
                    ))}
                    <span />
                    <button type="button" style={key} onClick={() => press('0')} disabled={waitMs > 0}>0</button>
                    <button type="button" style={key} aria-label="Delete last digit" onClick={() => setPin(pin.slice(0, -1))} disabled={waitMs > 0}>⌫</button>
                </div>
                <button type="button" onClick={forgot} style={{ marginTop: 20, background: 'none', border: 0, color: 'var(--text-secondary)', textDecoration: 'underline', fontSize: 13, cursor: 'pointer' }}>
                    Forgot PIN? Sign out
                </button>
            </div>
        </div>
    );
};

const cover = { position: 'fixed', inset: 0, zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: 'var(--bg-primary)', color: 'var(--text-primary)' };
const key = { padding: '16px 0', fontSize: 20, borderRadius: 12, border: '1px solid var(--border-color)', background: 'var(--bg-card, transparent)', color: 'var(--text-primary)', cursor: 'pointer' };

export default AppLock;
