import React, { useState, useRef, useEffect } from 'react';
import { FaMicrophone, FaStop } from 'react-icons/fa';
import { speechSupported, listen, getVoiceLang, localeOf } from '../../utils/speech';

/**
 * Small microphone button for dictating into ONE field. Renders nothing where speech recognition
 * is not available (the phone keyboard's own microphone still works there).
 * onText(text, { locale }) receives the finished phrase.
 */
const VoiceButton = ({ onText, onError, label = 'Speak this field', style }) => {
    const [listening, setListening] = useState(false);
    const control = useRef(null);

    useEffect(() => () => { if (control.current) control.current.stop(); }, []);

    if (!speechSupported()) return null;

    const toggle = () => {
        if (listening && control.current) { control.current.stop(); return; }
        const lang = getVoiceLang();
        if (onError) onError('');
        setListening(true);
        const started = listen({
            lang,
            onFinal: (text) => onText && onText(text, { locale: localeOf(lang) }),
            onError: (message) => { setListening(false); if (onError) onError(message); },
            onEnd: () => { setListening(false); control.current = null; },
        });
        if (started) control.current = started; else setListening(false);
    };

    return (
        <button type="button" className={`voice-btn${listening ? ' listening' : ''}`} onClick={toggle}
            aria-label={listening ? 'Stop listening' : label} aria-pressed={listening} title={listening ? 'Listening… tap to stop' : label} style={style}>
            {listening ? <FaStop /> : <FaMicrophone />}
        </button>
    );
};

export default VoiceButton;
