import type { FinanceTransaction } from '../types/planner';

export function escapeCsvCell(value: string | number): string {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function financeTransactionsToCsv(
  transactions: FinanceTransaction[],
): string {
  const header = ['Date', 'Title', 'Type', 'Category', 'Amount', 'Notes', 'Recurring'];
  const rows = transactions
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .map((transaction) => [
      transaction.date,
      transaction.title,
      transaction.type,
      transaction.category,
      transaction.amount,
      transaction.notes,
      transaction.recurring ?? 'none',
    ].map(escapeCsvCell).join(','));
  return [header.join(','), ...rows].join('\r\n');
}
