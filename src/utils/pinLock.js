import { storage } from './storage';

/**
 * Local app lock: a 4 to 6 digit PIN that is asked for when the app has been in the background for a while.
 * The PIN itself is never stored. Only a salted PBKDF2 hash is kept on the phone.
 * This keeps a casual person who picks up an unlocked phone out of the finances. It is not a replacement for
 * the phone's own screen lock, and it does not encrypt data that is already on the device.
 */
const KEY = 'app_lock';
const ITERATIONS = 150000;
const FREE_TRIES = 5; // wrong PINs allowed before delays start

export const LOCK_DELAYS = [
    { value: 0, label: 'Right away' },
    { value: 60, label: 'After 1 minute' },
    { value: 300, label: 'After 5 minutes' },
    { value: 900, label: 'After 15 minutes' },
];

export const pinLockSupported = () => !!(typeof window !== 'undefined' && window.crypto && window.crypto.subtle);
export const isValidPin = (pin) => /^\d{4,6}$/.test(String(pin));

/** Rejects PINs that are guessed first: 0000, 1111, 1234, 4321 and the like. */
export const isWeakPin = (pin) => {
    const p = String(pin);
    if (/^(\d)\1+$/.test(p)) return true;
    const digits = p.split('').map(Number);
    const up = digits.every((d, i) => i === 0 || d === digits[i - 1] + 1);
    const down = digits.every((d, i) => i === 0 || d === digits[i - 1] - 1);
    return up || down;
};

const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex) => new Uint8Array((hex.match(/../g) || []).map((h) => parseInt(h, 16)));

async function derive(pin, salt) {
    const key = await window.crypto.subtle.importKey('raw', new TextEncoder().encode(String(pin)), 'PBKDF2', false, ['deriveBits']);
    const bits = await window.crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' }, key, 256);
    return toHex(new Uint8Array(bits));
}

const sameHash = (a, b) => {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
};

const read = async () => (await storage.get(KEY)) || null;

/** What the screens need to know. Never includes the hash or salt. */
export async function getLockState() {
    const s = await read();
    if (!s || !s.hash) return { enabled: false, timeoutSec: 60, length: 0 };
    return { enabled: true, timeoutSec: s.timeoutSec, length: s.length || 4 };
}

export async function enablePin(pin, timeoutSec = 60) {
    if (!pinLockSupported()) throw new Error('This device cannot protect a PIN. App lock is not available.');
    if (!isValidPin(pin)) throw new Error('PIN must be 4 to 6 digits');
    if (isWeakPin(pin)) throw new Error('That PIN is too easy to guess. Avoid repeats like 1111 and runs like 1234.');
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const hash = await derive(pin, salt);
    await storage.set(KEY, { salt: toHex(salt), hash, length: String(pin).length, timeoutSec, fails: 0, lockedUntil: 0 });
}

/** Returns { ok: true } or { ok: false, retryInMs, triesLeft }. Repeated misses add growing waits (30 s, 1 min, 2 min... up to 15 min). */
export async function verifyPin(pin) {
    const s = await read();
    if (!s || !s.hash) return { ok: true };
    const now = Date.now();
    if (s.lockedUntil && s.lockedUntil > now) return { ok: false, retryInMs: s.lockedUntil - now, triesLeft: 0 };

    const attempt = await derive(pin, fromHex(s.salt));
    if (sameHash(attempt, s.hash)) {
        await storage.set(KEY, { ...s, fails: 0, lockedUntil: 0 });
        return { ok: true };
    }
    const fails = (s.fails || 0) + 1;
    let lockedUntil = 0;
    if (fails >= FREE_TRIES) lockedUntil = now + Math.min(30000 * 2 ** (fails - FREE_TRIES), 15 * 60 * 1000);
    await storage.set(KEY, { ...s, fails, lockedUntil });
    return { ok: false, retryInMs: lockedUntil ? lockedUntil - now : 0, triesLeft: Math.max(0, FREE_TRIES - fails) };
}

export async function setLockDelay(timeoutSec) {
    const s = await read();
    if (s) await storage.set(KEY, { ...s, timeoutSec });
}

export const disablePin = () => storage.remove(KEY);
