import React from 'react';

export const Loading = ({ label }) => (
    <div style={{ textAlign: 'center', padding: '32px' }}>
        <div className="spinner" style={{ margin: '0 auto' }} />
        {label && <p style={{ marginTop: '12px', fontSize: '13px', color: 'var(--text-secondary)' }}>{label}</p>}
    </div>
);

export const ErrorBanner = ({ message, onClose }) => !message ? null : (
    <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '12px', fontSize: '13px', display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
        <span>{message}</span>
        {onClose && <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}>✕</button>}
    </div>
);

export const Empty = ({ icon, title, hint, children }) => (
    <div className="card" style={{ textAlign: 'center', padding: '32px 16px' }}>
        {icon && <div style={{ fontSize: '36px', marginBottom: '8px' }}>{icon}</div>}
        <h3 style={{ fontSize: '15px' }}>{title}</h3>
        {hint && <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>{hint}</p>}
        {children && <div style={{ marginTop: '14px' }}>{children}</div>}
    </div>
);

export const Stat = ({ label, value, tone, sub }) => (
    <div className="card" style={{ padding: '12px', marginBottom: 0 }}>
        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>{label}</div>
        <div style={{ fontSize: '16px', fontWeight: 600, fontFamily: 'var(--font-mono)', color: tone ? `var(--${tone})` : 'var(--text-primary)', wordBreak: 'break-word' }}>{value}</div>
        {sub && <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>{sub}</div>}
    </div>
);

export const Chips = ({ options, value, onChange }) => (
    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
        {options.map((o) => (
            <button key={o.value} className={`chip ${value === o.value ? 'active' : ''}`} onClick={() => onChange(o.value)}>{o.label}</button>
        ))}
    </div>
);

export const SectionTitle = ({ children, right }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '16px 0 8px' }}>
        <h3 style={{ fontSize: '14px' }}>{children}</h3>
        {right}
    </div>
);

export const SearchBox = ({ value, onChange, placeholder = 'Search...', ...rest }) => (
    <input className="input" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} style={{ marginBottom: '12px' }} {...rest} />
);

export const smallBtn = { padding: '4px 10px', fontSize: '12px', width: 'auto' };

export const methodLabel = (m) => ({ cash: 'Cash', mpesa: 'M-Pesa', card: 'Card', bank: 'Bank', credit: 'Credit', other: 'Other' }[m] || m || '-');
