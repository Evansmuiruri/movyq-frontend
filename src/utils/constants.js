/**
 * App Constants
 */

export const APP_NAME = 'MovyQ';
export const APP_SLOGAN = 'Optimizing Money. Creating Value. Delivering Quality Returns.';
export const APP_MEANING = [
    { letter: 'M', word: 'Money Optimization', text: 'Efficient allocation and management of financial resources.' },
    { letter: 'O', word: 'Value', text: 'Creating and preserving financial worth.' },
    { letter: 'V', word: 'Yield', text: 'Generating sustainable returns on investments.' },
    { letter: 'Q', word: 'Quality', text: 'Ensuring accuracy, transparency, accountability and sound financial decisions.' },
];
export const APP_PHILOSOPHY = 'Maximizing financial potential through strategic resource management, value creation and sustainable profitability.';
export const APP_VERSION = '2.0.0';
export const CURRENCY = 'KSh';
export const CURRENCY_CODE = 'KES';

export const TRANSACTION_TYPES = {
    SENT: 'sent',
    RECEIVED: 'received',
    AIRTIME: 'airtime',
    TILL: 'till',
    WITHDRAW: 'withdraw',
    DEPOSIT: 'deposit'
};

export const TRANSACTION_TYPE_LABELS = {
    sent: 'Sent',
    received: 'Received',
    airtime: 'Airtime',
    till: 'Till Payment',
    withdraw: 'Withdrawal',
    deposit: 'Deposit'
};

export const CATEGORY_COLORS = {
    Groceries: '#22C55E',
    Transport: '#3B82F6',
    Airtime: '#F59E0B',
    Utilities: '#8B5CF6',
    Housing: '#EC4899',
    Dining: '#F97316',
    Shopping: '#06B6D4',
    Health: '#EF4444',
    Education: '#6366F1',
    Income: '#22C55E',
    Transfer: '#94A3B8',
    Loan: '#F59E0B',
    Banking: '#64748B',
    Uncategorized: '#94A3B8'
};

export const AGRICULTURE_INPUT_TYPES = {
    SEED: 'seed',
    FERTILIZER: 'fertilizer',
    PESTICIDE: 'pesticide',
    HERBICIDE: 'herbicide',
    LABOUR: 'labour',
    MACHINERY: 'machinery',
    TRANSPORT: 'transport',
    STORAGE: 'storage',
    IRRIGATION: 'irrigation',
    VETERINARY: 'veterinary',
    OTHER: 'other'
};

export const AGRICULTURE_INPUT_LABELS = {
    seed: 'Seed',
    fertilizer: 'Fertilizer',
    pesticide: 'Pesticide',
    herbicide: 'Herbicide',
    labour: 'Labour',
    machinery: 'Machinery',
    transport: 'Transport',
    storage: 'Storage',
    irrigation: 'Irrigation',
    veterinary: 'Veterinary',
    other: 'Other'
};

export const DAIRY_FEED_TYPES = {
    HAY: 'hay',
    SILAGE: 'silage',
    CONCENTRATE: 'concentrate',
    MINERAL: 'mineral',
    PASTURE: 'pasture',
    OTHER: 'other'
};

export const PERIODS = [
    { value: 'week', label: 'Weekly' },
    { value: 'month', label: 'Monthly' },
    { value: 'quarter', label: 'Quarterly' },
    { value: 'year', label: 'Yearly' }
];

// Build flag: REACT_APP_STANDALONE_MODULE=business boots straight into the POS and hides the other modules.
export const STANDALONE_MODULE = process.env.REACT_APP_STANDALONE_MODULE || '';
export const IS_BUSINESS_STANDALONE = STANDALONE_MODULE === 'business';

export const LIVESTOCK_SPECIES = {
    cattle: { label: 'Cattle', plural: 'Cattle', idLabel: 'Tag ID', purposes: ['dairy', 'meat', 'breeding', 'mixed'] },
    goat: { label: 'Goat', plural: 'Goats', idLabel: 'Tag ID', purposes: ['dairy', 'meat', 'breeding', 'mixed'] },
    poultry: { label: 'Poultry', plural: 'Poultry', idLabel: 'Flock / batch ID', purposes: ['eggs', 'meat', 'breeding', 'mixed'] }
};

export const LIVESTOCK_PURPOSE_LABELS = {
    dairy: 'Dairy (milk)', meat: 'Meat', eggs: 'Eggs (layers)', breeding: 'Breeding', mixed: 'Mixed / dual purpose'
};

export const LIVESTOCK_SALE_TYPES = {
    eggs: 'Eggs', birds: 'Birds (live)', live_animal: 'Live animal', meat: 'Meat', manure: 'Manure', other: 'Other'
};

export const PAYMENT_METHODS = [
    { value: 'cash', label: 'Cash' },
    { value: 'mpesa', label: 'M-Pesa' },
    { value: 'card', label: 'Card' },
    { value: 'bank', label: 'Bank' }
];
