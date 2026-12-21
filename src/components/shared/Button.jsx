import React from 'react';

const Button = ({
    children,
    variant = 'primary',
    size = 'medium',
    fullWidth = false,
    disabled = false,
    loading = false,
    onClick,
    type = 'button',
    className = '',
    ...props
}) => {
    const variants = {
        primary: 'btn-primary',
        secondary: 'btn-secondary',
        outline: 'btn-outline',
        danger: 'btn-danger',
        success: 'btn-success'
    };
    
    const sizes = {
        small: { padding: '6px 12px', fontSize: '12px' },
        medium: { padding: '10px 20px', fontSize: '14px' },
        large: { padding: '14px 24px', fontSize: '16px' }
    };
    
    return (
        <button
            type={type}
            className={`btn ${variants[variant] || 'btn-primary'} ${className}`}
            style={{
                width: fullWidth ? '100%' : 'auto',
                ...sizes[size],
                ...(disabled || loading ? { opacity: 0.6, cursor: 'not-allowed' } : {})
            }}
            onClick={onClick}
            disabled={disabled || loading}
            {...props}
        >
            {loading ? (
                <span className="spinner" style={{ width: '16px', height: '16px', borderWidth: '2px' }} />
            ) : children}
        </button>
    );
};

export default Button;