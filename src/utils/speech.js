import { normalizeNumbers } from './spokenNumbers';

/**
 * Voice typing through the browser's speech recognition (Chrome, Edge, Safari, Android Chrome).
 * Android WebViews inside an installed app usually do not have it; speechSupported() is then false and
 * the microphone buttons simply do not appear (the phone keyboard's own microphone still works in every field).
 */
const Recognition = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;

export const speechSupported = () => !!Recognition;

export const VOICE_LANGS = [
    { value: 'en-KE', label: 'English (Kenya)', locale: 'en' },
    { value: 'sw-KE', label: 'Kiswahili', locale: 'sw' },
    { value: 'en-US', label: 'English (US)', locale: 'en' },
];

const LANG_KEY = 'pesamind_voice_lang';
export const getVoiceLang = () => {
    try { return localStorage.getItem(LANG_KEY) || 'en-KE'; } catch (e) { return 'en-KE'; }
};
export const setVoiceLang = (lang) => {
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* private mode: keep the default */ }
};
export const localeOf = (lang) => (VOICE_LANGS.find((l) => l.value === lang)?.locale || String(lang).slice(0, 2));

const ERRORS = {
    'not-allowed': 'Microphone access is blocked. Allow the microphone for this app in your browser or phone settings.',
    'service-not-allowed': 'Microphone access is blocked. Allow the microphone for this app in your browser or phone settings.',
    'no-speech': 'Nothing was heard. Tap the microphone and speak clearly.',
    'audio-capture': 'No microphone was found on this device.',
    network: 'Voice typing needs an internet connection.',
};

/**
 * Starts listening. Returns { stop } or null when unsupported.
 * onInterim(text) streams partial words; onFinal(text) delivers the finished phrase once.
 */
export function listen({ lang = getVoiceLang(), onInterim, onFinal, onError, onEnd } = {}) {
    if (!Recognition) return null;
    const rec = new Recognition();
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    let finalText = '';
    let delivered = false;
    rec.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
            const piece = event.results[i][0].transcript;
            if (event.results[i].isFinal) finalText += piece; else interim += piece;
        }
        if (interim && onInterim) onInterim((finalText + interim).trim());
    };
    rec.onerror = (event) => {
        if (event.error === 'aborted') return;
        if (onError) onError(ERRORS[event.error] || 'Voice typing stopped. Please try again.');
    };
    rec.onend = () => {
        if (!delivered && finalText.trim() && onFinal) { delivered = true; onFinal(finalText.trim()); }
        if (onEnd) onEnd();
    };
    try { rec.start(); } catch (e) { if (onError) onError('Voice typing could not start. Please try again.'); return null; }
    return { stop: () => { try { rec.stop(); } catch (e) { /* already stopped */ } } };
}

/** What to put in a field after dictation. Numbers are reduced to digits; text is appended to what is there. */
export function dictationToValue(text, { numeric = false, current = '', locale = 'en' } = {}) {
    const normalised = normalizeNumbers(text, locale);
    if (numeric) {
        const m = normalised.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
        return m ? m[0] : null;
    }
    const cleaned = normalised.trim();
    if (!cleaned) return null;
    return current ? `${String(current).trim()} ${cleaned}` : cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}
