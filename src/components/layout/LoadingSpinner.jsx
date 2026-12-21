import React from 'react';

const LoadingSpinner = ({ size = 40, color = 'var(--secondary)' }) => {
    return (
        <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
        }}>
            <div
                className="spinner"
                style={{
                    width: size,
                    height: size,
                    borderColor: color,
                    borderTopColor: 'transparent'
                }}
            />
        </div>
    );
};

export default LoadingSpinner;