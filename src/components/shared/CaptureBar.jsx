import React, { useState, useRef, useEffect } from 'react';
import { FaCamera, FaImage, FaMicrophone, FaStop } from 'react-icons/fa';
import { extractFromPhoto, extractFromSpeech } from '../../utils/captureApi';
import { nativeCameraAvailable, takePhotoFile } from '../../utils/camera';
import { speechSupported, listen, getVoiceLang, setVoiceLang, localeOf, VOICE_LANGS } from '../../utils/speech';

/**
 * "Scan or speak" toolbar for any data-entry form.
 *
 *   <CaptureBar fields={[{ name, label, type, options }]} hint="a shop receipt"
 *               onApply={(result) => setForm((f) => ({ ...f, ...result.values }))} />
 *
 * - Take photo: opens the camera. Upload photo: pick one from the gallery.
 * - Speak: say the whole entry ("amount two thousand paid to Kamau Stores category transport").
 * Nothing is saved here: the values are placed in the form for the person to check and save.
 *
 * kind="form" (default) -> onApply({ values })   kind="sale_items" -> onApply({ items, ... })   kind="text" -> onApply({ text })
 */
const CaptureBar = ({ fields = [], kind = 'form', hint = '', onApply, photo = true, voice = true, title = 'Fill in from a photo or by voice' }) => {
    const [busy, setBusy] = useState('');          // '', 'photo', 'listening', 'reading'
    const [message, setMessage] = useState(null);  // { tone: 'ok' | 'error' | 'info', text }
    const [heard, setHeard] = useState('');
    const [lang, setLang] = useState(getVoiceLang());
    const cameraRef = useRef(null);
    const galleryRef = useRef(null);
    const control = useRef(null);
    const canSpeak = voice && speechSupported();

    useEffect(() => () => { if (control.current) control.current.stop(); }, []);

    const labelOf = (name) => fields.find((f) => f.name === name)?.label || name;

    const finish = (result) => {
        let text;
        if (kind === 'form') {
            const names = Object.keys(result.values || {});
            if (names.length === 0) {
                setMessage({ tone: 'error', text: 'Nothing could be read from that. Try a clearer, closer photo, or say it again more slowly.' });
                return;
            }
            text = `Filled in ${names.map(labelOf).join(', ')}. Please check the details, then save.`;
        } else if (kind === 'sale_items') {
            if (!result.items || result.items.length === 0) {
                setMessage({ tone: 'error', text: 'No items were found. Try a clearer photo or say the items again, e.g. "two sugar and one bread".' });
                return;
            }
            text = `Found ${result.items.length} item${result.items.length === 1 ? '' : 's'}.`;
        } else {
            if (!result.text) { setMessage({ tone: 'error', text: 'No text could be read from that photo.' }); return; }
            text = 'Text read from the photo.';
        }
        if (onApply) onApply(result);
        setMessage({ tone: 'ok', text: result.engine === 'local' && kind === 'form' ? `${text} (Simple matching was used; check carefully.)` : text });
    };

    const processFile = async (file) => {
        setMessage(null); setBusy('photo');
        try {
            finish(await extractFromPhoto(file, { fields, kind, hint }));
        } catch (err) {
            setMessage({ tone: err.code === 'scan_not_configured' ? 'info' : 'error', text: err.message });
        } finally { setBusy(''); }
    };

    const handleFile = (event) => {
        const file = event.target.files && event.target.files[0];
        event.target.value = ''; // allow choosing the same photo again
        if (file) processFile(file);
    };

    // In the app, "Take photo" opens the camera directly. In a browser it falls back to the phone's own camera picker.
    const handleTakePhoto = async () => {
        if (!nativeCameraAvailable()) { if (cameraRef.current) cameraRef.current.click(); return; }
        setMessage(null);
        try {
            const file = await takePhotoFile();
            if (file) await processFile(file);
        } catch (err) {
            setMessage({ tone: 'error', text: err.message });
        }
    };

    const toggleSpeak = () => {
        if (busy === 'listening' && control.current) { control.current.stop(); return; }
        setMessage(null); setHeard('');
        setBusy('listening');
        const started = listen({
            lang,
            onInterim: setHeard,
            onFinal: async (text) => {
                setHeard(text); setBusy('reading');
                try { finish(await extractFromSpeech(text, { fields, kind, hint, locale: localeOf(lang) })); }
                catch (err) { setMessage({ tone: 'error', text: err.message }); }
                finally { setBusy(''); }
            },
            onError: (text) => { setMessage({ tone: 'error', text }); setBusy(''); },
            onEnd: () => { control.current = null; setBusy((b) => (b === 'listening' ? '' : b)); },
        });
        if (started) control.current = started; else setBusy('');
    };

    const changeLang = (value) => { setLang(value); setVoiceLang(value); };
    const working = busy === 'photo' || busy === 'reading';

    if (!photo && !canSpeak) return null;

    return (
        <div className="capture-bar" role="group" aria-label={title}>
            <div className="capture-title">{title}</div>
            <div className="capture-actions">
                {photo && (
                    <>
                        <button type="button" className="capture-btn" disabled={working || busy === 'listening'} onClick={handleTakePhoto}>
                            <FaCamera /> Take photo
                        </button>
                        <button type="button" className="capture-btn" disabled={working || busy === 'listening'} onClick={() => galleryRef.current && galleryRef.current.click()}>
                            <FaImage /> Upload photo
                        </button>
                        <input ref={cameraRef} type="file" accept="image/*" capture="environment" onChange={handleFile} hidden />
                        <input ref={galleryRef} type="file" accept="image/*" onChange={handleFile} hidden />
                    </>
                )}
                {canSpeak && (
                    <>
                        <button type="button" className={`capture-btn${busy === 'listening' ? ' listening' : ''}`} disabled={working} onClick={toggleSpeak}>
                            {busy === 'listening' ? <><FaStop /> Stop</> : <><FaMicrophone /> Speak</>}
                        </button>
                        <select className="capture-lang" value={lang} onChange={(e) => changeLang(e.target.value)} aria-label="Voice language" disabled={busy !== ''}>
                            {VOICE_LANGS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                        </select>
                    </>
                )}
            </div>
            {busy === 'photo' && <div className="capture-note">Reading the photo…</div>}
            {busy === 'listening' && <div className="capture-note">Listening… {heard && <em>“{heard}”</em>}</div>}
            {busy === 'reading' && <div className="capture-note">Working out the details… {heard && <em>“{heard}”</em>}</div>}
            {message && <div className={`capture-note ${message.tone}`} role={message.tone === 'error' ? 'alert' : 'status'}>{message.text}</div>}
        </div>
    );
};

export default CaptureBar;
