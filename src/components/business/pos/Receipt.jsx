import React, { useState } from 'react';
import { Share } from '@capacitor/share';
import { FaShareAlt, FaWhatsapp, FaBan } from 'react-icons/fa';
import { formatCurrency } from '../../../utils/formatters';
import Button from '../../shared/Button';
import { formatDateTime } from './bizApi';
import { methodLabel } from './ui';

const money = (n) => formatCurrency(n || 0);

export const waNumber = (phone) => {
    const d = String(phone || '').replace(/\D/g, '');
    if (!d) return '';
    if (d.startsWith('254')) return d;
    if (d.startsWith('0')) return `254${d.slice(1)}`;
    if (d.length === 9) return `254${d}`;
    return d;
};

export const receiptText = (sale, businessName) => {
    const lines = [businessName, sale.branch_name, `Receipt ${sale.receipt_no}`, formatDateTime(sale.created_at)];
    if (sale.employee_name) lines.push(`Served by: ${sale.employee_name}`);
    if (sale.customer_name) lines.push(`Customer: ${sale.customer_name}`);
    lines.push('');
    sale.items.forEach((i) => lines.push(`${i.name}: ${i.quantity} x ${money(i.unit_price)} = ${money(i.line_total)}`));
    lines.push('');
    if (sale.discount > 0) lines.push(`Discount: -${money(sale.discount)}`);
    if (sale.tax > 0) lines.push(`Tax: ${money(sale.tax)}`);
    lines.push(`TOTAL: ${money(sale.total)}`);
    lines.push(`Paid (${methodLabel(sale.payment_method)}): ${money(sale.amount_paid)}`);
    if (sale.balance > 0) lines.push(`Balance due: ${money(sale.balance)}`);
    lines.push('', 'Thank you for shopping with us!');
    return lines.join('\n');
};

const Row = ({ label, value, strong, tone }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: strong ? '15px' : '13px', fontWeight: strong ? 700 : 400, color: tone ? `var(--${tone})` : undefined, padding: '2px 0' }}>
        <span>{label}</span><span className="mono">{value}</span>
    </div>
);

const Receipt = ({ sale, businessName, onClose, onVoid }) => {
    const [note, setNote] = useState('');
    const text = receiptText(sale, businessName);
    const voided = sale.status === 'voided';

    const share = async () => {
        try {
            await Share.share({ title: `Receipt ${sale.receipt_no}`, text });
        } catch (err) {
            try {
                await navigator.clipboard.writeText(text);
                setNote('Receipt copied to clipboard');
            } catch {
                setNote('Sharing is not available on this device');
            }
        }
    };

    const whatsapp = () => {
        const number = waNumber(sale.customer_phone);
        window.open(`https://wa.me/${number}?text=${encodeURIComponent(text)}`, '_blank');
    };

    return (
        <div>
            <div style={{ textAlign: 'center', marginBottom: '12px' }}>
                <h3 style={{ fontSize: '16px' }}>{businessName}</h3>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{sale.branch_name}</p>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    {sale.receipt_no} • {formatDateTime(sale.created_at)}
                </p>
                {voided && <p style={{ color: 'var(--danger)', fontWeight: 700, marginTop: '6px' }}>VOIDED</p>}
            </div>

            {(sale.customer_name || sale.employee_name) && (
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                    {sale.customer_name && <>Customer: {sale.customer_name}  </>}
                    {sale.employee_name && <>Served by: {sale.employee_name}</>}
                </p>
            )}

            <div style={{ borderTop: '1px dashed var(--border-color)', borderBottom: '1px dashed var(--border-color)', padding: '8px 0', marginBottom: '8px' }}>
                {sale.items.map((i) => (
                    <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '3px 0' }}>
                        <span>{i.name} <span style={{ color: 'var(--text-secondary)' }}>x{i.quantity} @ {money(i.unit_price)}</span></span>
                        <span className="mono">{money(i.line_total)}</span>
                    </div>
                ))}
            </div>

            {sale.discount > 0 && <Row label="Discount" value={`-${money(sale.discount)}`} />}
            {sale.tax > 0 && <Row label="Tax" value={money(sale.tax)} />}
            <Row label="Total" value={money(sale.total)} strong />
            <Row label={`Paid (${methodLabel(sale.payment_method)})`} value={money(sale.amount_paid)} />
            {sale.change > 0 && <Row label="Change" value={money(sale.change)} />}
            {sale.balance > 0 && !voided && <Row label="Balance due" value={money(sale.balance)} tone="danger" strong />}
            {sale.payment_reference && <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '6px' }}>Ref: {sale.payment_reference}</p>}

            {note && <p style={{ fontSize: '12px', color: 'var(--success)', marginTop: '8px' }}>{note}</p>}

            <div style={{ display: 'flex', gap: '8px', marginTop: '16px', flexWrap: 'wrap' }}>
                <Button variant="outline" onClick={share} style={{ flex: 1 }}><FaShareAlt /> Share</Button>
                {sale.customer_phone && <Button variant="outline" onClick={whatsapp} style={{ flex: 1 }}><FaWhatsapp /> WhatsApp</Button>}
            </div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                {!voided && onVoid && (
                    <Button variant="danger" onClick={() => onVoid(sale)} style={{ flex: 1 }}><FaBan /> Void sale</Button>
                )}
                <Button onClick={onClose} style={{ flex: 1 }}>Done</Button>
            </div>
        </div>
    );
};

export default Receipt;
