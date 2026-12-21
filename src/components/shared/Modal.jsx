import React from 'react';
import { FaTimes } from 'react-icons/fa';

const Modal = ({ isOpen, onClose, title, children, size = 'medium' }) => {
    if (!isOpen) return null;
    
    const sizes = {
        small: '400px',
        medium: '500px',
        large: '700px',
        full: '95%'
    };
    
    return (
        <div
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0, 0, 0, 0.8)',
                zIndex: 1000,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16px',
                animation: 'fadeIn 0.2s ease'
            }}
            onClick={onClose}
        >
            <div
                style={{
                    background: 'var(--bg-secondary)',
                    borderRadius: '16px',
                    width: sizes[size],
                    maxWidth: '100%',
                    maxHeight: '90vh',
                    overflow: 'auto',
                    padding: '24px',
                    position: 'relative',
                    animation: 'slideUp 0.3s ease'
                }}
                onClick={(e) => e.stopPropagation()}
            >
                {onClose && (
                    <button
                        onClick={onClose}
                        style={{
                            position: 'absolute',
                            top: '12px',
                            right: '12px',
                            background: 'none',
                            border: 'none',
                            color: 'var(--text-secondary)',
                            fontSize: '20px',
                            cursor: 'pointer',
                            zIndex: 10
                        }}
                    >
                        <FaTimes />
                    </button>
                )}
                
                {title && (
                    <h2 style={{ fontSize: '18px', marginBottom: '16px', paddingRight: '30px' }}>
                        {title}
                    </h2>
                )}
                
                {children}
            </div>
        </div>
    );
};

export default Modal;