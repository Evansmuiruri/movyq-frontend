import React, { useState } from 'react';

const Tabs = ({ tabs, defaultTab = 0, onTabChange }) => {
    const [activeTab, setActiveTab] = useState(defaultTab);
    
    const handleTabChange = (index) => {
        setActiveTab(index);
        if (onTabChange) onTabChange(index);
    };
    
    return (
        <div>
            <div style={{
                display: 'flex',
                borderBottom: '1px solid var(--border-color)',
                marginBottom: '16px',
                overflowX: 'auto'
            }}>
                {tabs.map((tab, index) => (
                    <button
                        key={index}
                        onClick={() => handleTabChange(index)}
                        style={{
                            padding: '10px 20px',
                            background: 'none',
                            border: 'none',
                            color: activeTab === index ? 'var(--secondary)' : 'var(--text-secondary)',
                            cursor: 'pointer',
                            fontSize: '14px',
                            fontWeight: activeTab === index ? '600' : '400',
                            borderBottom: activeTab === index ? '2px solid var(--secondary)' : 'none',
                            transition: 'all 0.2s',
                            whiteSpace: 'nowrap'
                        }}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>
            <div>
                {tabs[activeTab]?.content}
            </div>
        </div>
    );
};

export default Tabs;