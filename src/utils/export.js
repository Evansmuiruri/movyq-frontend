/**
 * Export utilities for PDF, Excel, CSV
 */

import { formatCurrency, formatDate } from './formatters';

// CSV Export
export const exportToCSV = (data, filename = 'export.csv') => {
    if (!data || data.length === 0) {
        console.warn('No data to export');
        return;
    }
    
    const headers = Object.keys(data[0]);
    const csvRows = [];
    
    csvRows.push(headers.join(','));
    
    for (const row of data) {
        const values = headers.map(header => {
            const val = row[header] || '';
            return `"${String(val).replace(/"/g, '""')}"`;
        });
        csvRows.push(values.join(','));
    }
    
    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};

// Format data for transaction export
export const formatTransactionsForExport = (transactions) => {
    return transactions.map(tx => ({
        'Date': formatDate(tx.transaction_date),
        'Type': tx.type,
        'Amount': formatCurrency(tx.amount),
        'Counterparty': tx.counterparty || 'Unknown',
        'Category': tx.category || 'Uncategorized',
        'Description': tx.description || ''
    }));
};

// Format data for agriculture export
export const formatAgricultureForExport = (inputs, outputs) => {
    const rows = [];
    
    inputs.forEach(input => {
        rows.push({
            'Type': 'Input',
            'Category': input.input_type,
            'Description': input.description || '',
            'Quantity': input.quantity || 0,
            'Unit': input.unit || '',
            'Cost': formatCurrency(input.total_cost),
            'Supplier': input.supplier || '',
            'Date': formatDate(input.purchase_date)
        });
    });
    
    outputs.forEach(output => {
        rows.push({
            'Type': 'Output',
            'Category': output.output_type,
            'Description': output.description || '',
            'Quantity': output.quantity || 0,
            'Unit': output.unit || 'kg',
            'Cost': formatCurrency(output.total_value),
            'Supplier': output.buyer || '',
            'Date': formatDate(output.sale_date)
        });
    });
    
    return rows;
};

// PDF Export (using window.print for now - full PDF library can be added later)
export const exportToPDF = (elementId, filename = 'export.pdf') => {
    const element = document.getElementById(elementId);
    if (!element) {
        console.warn('Element not found');
        return;
    }
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
            <head>
                <title>${filename}</title>
                <style>
                    body { font-family: Arial, sans-serif; padding: 20px; }
                    table { width: 100%; border-collapse: collapse; }
                    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                    th { background: #f4f4f4; }
                </style>
            </head>
            <body>
                ${element.innerHTML}
            </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
};