import React from 'react';

/**
 * The MovyQ logo on a white tile. The logo uses a dark navy letter, so it needs
 * a light background to stay readable on the app's dark theme.
 */
const BrandMark = ({ size = 32, radius, style }) => (
    <img
        src={`${process.env.PUBLIC_URL}/logo192.png`}
        alt="MovyQ logo"
        width={size}
        height={size}
        style={{ borderRadius: radius ?? Math.round(size * 0.25), flexShrink: 0, display: 'block', ...style }}
    />
);

export default BrandMark;
