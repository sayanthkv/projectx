import { formatDateDDMMYYYY } from './format';

/**
 * Export transactions array to a downloadable CSV file (protected against CSV formula injection).
 */
export function exportTransactionsCSV(transactions = [], filename = 'project-x-transactions.csv') {
  const headers = ['Date', 'Type', 'Category', 'Description', 'Amount', 'Notes'];
  const escapeCell = (val) => {
    let str = String(val ?? '');
    // Prevent spreadsheet formula injection (=, +, -, @, tab, CR)
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = transactions.map((tx) => [
    formatDateDDMMYYYY(tx.date),
    tx.type,
    tx.category,
    tx.description,
    Number(tx.amount).toFixed(2),
    tx.notes || '',
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCell).join(','))
    .join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
