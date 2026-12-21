import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { pingServer } from '../../utils/appTracker';

/**
 * Registers the install with the admin dashboard when the app opens (and each time it returns to the front),
 * and shows an update notice when the admin has published a newer version.
 *   optional  -> a small dismissible bar
 *   required  -> a full screen notice until the person updates
 */
const openStore = (url) => {
    if (!url) return;
    if (Capacitor.isNativePlatform()) Browser.open({ url }).catch(() => {});
    else window.open(url, '_blank', 'noopener');
};

const UpdatePrompt = () => {
    const [update, setUpdate] = useState(null);
    const [dismissed, setDismissed] = useState(false);

    useEffect(() => {
        let cancelled = false;
        let listener = null;
        const run = async (force) => {
            const result = await pingServer({ force });
            if (!cancelled && result) setUpdate(result.status === 'none' ? null : result);
        };
        run(true);
        if (Capacitor.isNativePlatform()) {
            CapApp.addListener('appStateChange', ({ isActive }) => { if (isActive) run(false); })
                .then((handle) => { listener = handle; })
                .catch(() => {});
        }
        return () => { cancelled = true; if (listener) listener.remove(); };
    }, []);

    if (!update || update.status === 'none') return null;

    if (update.status === 'required') {
        return (
            <div className="update-block" role="alertdialog" aria-modal="true" aria-label="Update required">
                <div className="update-card">
                    <h2>Update needed</h2>
                    <p>{update.message}</p>
                    <p className="update-version">Version {update.latest_version_name} is ready.</p>
                    <button type="button" className="btn btn-primary" onClick={() => openStore(update.url)}>Update now</button>
                </div>
            </div>
        );
    }

    if (dismissed) return null;
    return (
        <div className="update-banner" role="status">
            <span>Version {update.latest_version_name} is available. {update.message}</span>
            <button type="button" className="update-link" onClick={() => openStore(update.url)}>Update</button>
            <button type="button" className="update-close" aria-label="Dismiss" onClick={() => setDismissed(true)}>×</button>
        </div>
    );
};

export default UpdatePrompt;
