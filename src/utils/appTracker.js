import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Device } from '@capacitor/device';
import api from './api';
import { storage } from './storage';

/**
 * Tells the server this install exists and is being used, and gets back whether a newer version is available.
 * Sends: a random install id (not tied to the phone's hardware ids), platform, app version, phone model and OS version.
 * Never blocks the app: every failure is swallowed.
 */
const MIN_GAP_MS = 30 * 60 * 1000; // at most one ping per 30 minutes
let lastPing = 0;

const randomId = () => {
    if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
    const bytes = new Uint8Array(16);
    (window.crypto || window.msCrypto).getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
};

export async function getInstallId() {
    let id = await storage.get('install_id');
    if (!id) { id = randomId(); await storage.set('install_id', id); }
    return id;
}

async function describeApp() {
    const platform = Capacitor.getPlatform(); // 'android' | 'ios' | 'web'
    if (Capacitor.isNativePlatform()) {
        const [info, dev] = await Promise.all([CapApp.getInfo().catch(() => null), Device.getInfo().catch(() => null)]);
        return {
            platform,
            app_version: info && info.version,
            version_code: info ? parseInt(info.build, 10) || 0 : 0,
            device_model: dev ? [dev.manufacturer, dev.model].filter(Boolean).join(' ') : undefined,
            os_version: dev ? dev.osVersion : undefined,
        };
    }
    return { platform: 'web', app_version: process.env.REACT_APP_VERSION || '0.0.0', version_code: 0 };
}

/** Returns the update decision ({ status: 'none' | 'optional' | 'required', ... }) or null if nothing was learned. */
export async function pingServer({ force = false } = {}) {
    const now = Date.now();
    if (!force && now - lastPing < MIN_GAP_MS) return null;
    lastPing = now;
    try {
        const res = await api.post('/app/ping', { install_id: await getInstallId(), ...(await describeApp()) });
        return (res.data && res.data.update) || null;
    } catch (e) {
        lastPing = 0; // try again next time the app comes to the front
        return null;
    }
}
