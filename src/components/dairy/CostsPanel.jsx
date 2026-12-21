import React, { useState } from 'react';
import FeedCostList from './FeedCostList';
import AcaricideList from './AcaricideList';
import VetList from './VetList';

const tabsFor = (species) => [
    { key: 'feed', label: 'Feed' },
    { key: 'acaricide', label: species === 'poultry' ? 'Parasite control' : 'Acaricides' },
    { key: 'vet', label: species === 'poultry' ? 'Vet & vaccines' : 'Veterinary' },
];

const CostsPanel = ({ animalId, species }) => {
    const [tab, setTab] = useState('feed');
    const TABS = tabsFor(species);

    return (
        <div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                {TABS.map((t) => (
                    <button
                        key={t.key}
                        onClick={() => setTab(t.key)}
                        style={{
                            padding: '6px 14px', borderRadius: '20px',
                            border: tab === t.key ? '2px solid var(--secondary)' : '1px solid var(--border-color)',
                            background: tab === t.key ? 'rgba(59,130,246,0.1)' : 'transparent',
                            color: tab === t.key ? 'var(--secondary)' : 'var(--text-secondary)',
                            cursor: 'pointer', fontSize: '12px', fontWeight: tab === t.key ? '600' : '400',
                        }}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {tab === 'feed' && <FeedCostList animalId={animalId} />}
            {tab === 'acaricide' && <AcaricideList animalId={animalId} />}
            {tab === 'vet' && <VetList animalId={animalId} />}
        </div>
    );
};

export default CostsPanel;
