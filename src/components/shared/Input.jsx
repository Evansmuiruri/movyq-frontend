import React, { useState } from 'react';
import VoiceButton from './VoiceButton';
import { dictationToValue, speechSupported } from '../../utils/speech';

// Only plain text-like fields get a microphone (never passwords, emails, dates, files...)
const VOICE_TYPES = ['text', 'number', 'tel', 'search'];

const Input = ({
    label,
    type = 'text',
    value,
    onChange,
    placeholder,
    required = false,
    disabled = false,
    error = '',
    className = '',
    voice = true,
    ...props
}) => {
    const [voiceError, setVoiceError] = useState('');
    const showMic = voice !== false && !disabled && !!onChange && VOICE_TYPES.includes(type) && speechSupported();

    const handleSpoken = (text, { locale }) => {
        const next = dictationToValue(text, { numeric: type === 'number', current: type === 'text' ? value : '', locale });
        if (next === null) { setVoiceError(type === 'number' ? 'Say a number, for example "five hundred".' : 'Nothing was heard.'); return; }
        setVoiceError('');
        // Same shape a real keystroke gives, so every form's existing handleChange keeps working
        onChange({ target: { name: props.name, value: next, type } });
    };

    return (
        <div style={{ marginBottom: '16px' }}>
            {label && (
                <label style={{
                    display: 'block',
                    marginBottom: '6px',
                    fontSize: '14px',
                    fontWeight: '500'
                }}>
                    {label} {required && <span style={{ color: 'var(--danger)' }}>*</span>}
                </label>
            )}
            <div className="input-with-voice">
                <input
                    type={type}
                    className={`input ${error ? 'input-error' : ''} ${className}`}
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                    disabled={disabled}
                    style={{
                        ...(error ? { borderColor: 'var(--danger)' } : {}),
                        ...(showMic ? { paddingRight: '44px' } : {})
                    }}
                    {...props}
                />
                {showMic && <VoiceButton onText={handleSpoken} onError={setVoiceError} label={`Speak ${label || 'this field'}`} />}
            </div>
            {(error || voiceError) && (
                <p style={{
                    marginTop: '4px',
                    fontSize: '12px',
                    color: 'var(--danger)'
                }}>
                    {error || voiceError}
                </p>
            )}
        </div>
    );
};

export default Input;
