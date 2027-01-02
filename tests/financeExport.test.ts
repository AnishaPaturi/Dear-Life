import assert from 'node:assert/strict';
import test from 'node:test';
import { escapeCsvCell, financeTransactionsToCsv } from '../src/lib/financeExport';
import type { FinanceTransaction } from '../src/types/planner';

test('finance CSV escapes titles and notes safely', () => {
  assert.equal(escapeCsvCell('plain'), 'plain');
  assert.equal(escapeCsvCell('Cafe, "special"'), '"Cafe, ""special"""');
});

test('finance CSV exports real transactions without invented rows', () => {
  const transaction: FinanceTransaction = {
    id: 'tx-1',
    title: 'Rent',
    amount: 1500,
    type: 'expense',
    category: 'Bills',
    date: '2027-01-01',
    notes: 'Monthly, direct',
    recurring: 'monthly',
    createdAt: '2027-01-01T10:00:00Z',
  };
  const csv = financeTransactionsToCsv([transaction]);
  assert.ok(csv.startsWith('Date,Title,Type,Category,Amount,Notes,Recurring'));
  assert.ok(csv.includes('2027-01-01,Rent,expense,Bills,1500,"Monthly, direct",monthly'));
});
