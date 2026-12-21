import React from 'react';

const Card = ({ children, className = '', hoverable = false, ...props }) => {
    return (
        <div
            className={`card ${hoverable ? 'card-hoverable' : ''} ${className}`}
            style={{
                ...(hoverable ? { cursor: 'pointer', transition: 'all 0.2s' } : {})
            }}
            {...props}
        >
            {children}
        </div>
    );
};

export default Card;