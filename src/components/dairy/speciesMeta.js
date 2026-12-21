import { GiCow, GiGoat, GiChicken } from 'react-icons/gi';

export const SPECIES_ICON = { cattle: GiCow, goat: GiGoat, poultry: GiChicken };

export const speciesIcon = (species) => SPECIES_ICON[species] || GiCow;

// Cattle and goats can be milked when kept for dairy or dual purpose
export const isMilker = (a) => a.species !== 'poultry' && ['dairy', 'mixed'].includes(a.purpose);
export const isLayer = (a) => a.species === 'poultry' && ['eggs', 'mixed'].includes(a.purpose);

export const birthEventLabel = (species) => ({ cattle: 'Calving', goat: 'Kidding', poultry: 'Hatch' }[species] || 'Birth');

export const unitWord = (a) => (a.species === 'poultry' ? 'birds' : a.species === 'goat' ? 'goat' : 'head');
