import { format, parseISO, formatDistanceToNow } from 'date-fns';

export const formatCurrency = (amount) => {
  return `KSh ${Number(amount).toLocaleString('en-KE', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
};

export const formatDateShort = (dateString) => {
  if (!dateString) return 'N/A';
  try { return format(parseISO(dateString), 'dd MMM yyyy'); } catch { return dateString; }
};

export const formatDate = formatDateShort;

export const timeAgo = (dateString) => {
  if (!dateString) return 'N/A';
  try { return formatDistanceToNow(parseISO(dateString), { addSuffix: true }); } catch { return dateString; }
};

export const getTypeEmoji = (type) => {
  const map = { sent: '💸', received: '💰', airtime: '📱', till: '🏪', withdraw: '🏧', deposit: '🏦' };
  return map[type] || '💳';
};