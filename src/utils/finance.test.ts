import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateExpression,
  formatRupiah,
  computeWalletBalances,
  computeMonthlySummary,
  computeBudgetMetrics,
  computeFinancialHealthScore,
  computeSplitBill,
  buildCsvExport,
} from './finance';
import type { Transaction, Wallet } from '../types/finance';

test('evaluateExpression parses shorthand Indonesian currency math', () => {
  assert.equal(evaluateExpression('15k + 12k'), 27000);
  assert.equal(evaluateExpression('25rb * 2'), 50000);
  assert.equal(evaluateExpression('1.5jt - 200rb'), 1300000);
  assert.equal(evaluateExpression('50.000 + 25.000'), 75000);
  assert.equal(evaluateExpression('100k / 4'), 25000);
  assert.equal(evaluateExpression('(10k + 5k) × 3'), 45000);
  assert.equal(evaluateExpression('abc'), null);
  assert.equal(evaluateExpression('10k / 0'), null);
});

test('formatRupiah formats Indonesian currency and supports privacy masking', () => {
  assert.equal(formatRupiah(15000), 'Rp 15.000');
  assert.equal(formatRupiah(-25000, { signed: true }), '-Rp 25.000');
  assert.equal(formatRupiah(250000, { signed: true }), '+Rp 250.000');
  assert.equal(formatRupiah(1500000, { masked: true }), 'Rp ••••••');
});

test('computeWalletBalances tracks income, expense, and transfers accurately', () => {
  const wallets: Wallet[] = [
    { id: 'cash', name: 'Tunai', icon: '💵', color: '#10b981', initialBalance: 100000 },
    { id: 'bank', name: 'Rekening', icon: '🏦', color: '#0ea5e9', initialBalance: 500000 },
  ];
  const txs: Transaction[] = [
    {
      id: '1',
      type: 'income',
      amount: 1000000,
      walletId: 'bank',
      category: 'Gaji',
      note: 'Gaji bulanan',
      timestamp: '2026-12-01T09:00',
    },
    {
      id: '2',
      type: 'transfer',
      amount: 200000,
      walletId: 'bank',
      toWalletId: 'cash',
      category: 'Pindah Saldo',
      note: 'Tarik tunai',
      timestamp: '2026-12-02T10:00',
    },
    {
      id: '3',
      type: 'expense',
      amount: 50000,
      walletId: 'cash',
      category: 'Makan & Minum',
      note: 'Makan siang',
      timestamp: '2026-12-02T12:00',
    },
  ];

  const balances = computeWalletBalances(wallets, txs);
  assert.equal(balances.cash, 250000);
  assert.equal(balances.bank, 1300000);
});

test('computeMonthlySummary & computeBudgetMetrics calculate totals and safe daily allowance', () => {
  const txs: Transaction[] = [
    {
      id: '1',
      type: 'income',
      amount: 5000000,
      walletId: 'bank',
      category: 'Gaji',
      note: '',
      timestamp: '2026-12-05T09:00',
    },
    {
      id: '2',
      type: 'expense',
      amount: 700000,
      walletId: 'bank',
      category: 'Belanja Harian',
      note: '',
      timestamp: '2026-12-10T15:00',
    },
    {
      id: '3',
      type: 'expense',
      amount: 300000,
      walletId: 'cash',
      category: 'Makan & Minum',
      note: '',
      timestamp: '2026-11-15T15:00', // previous month, excluded
    },
  ];

  const summary = computeMonthlySummary(transactionsOrEmpty(txs), '2026-12');
  assert.equal(summary.income, 5000000);
  assert.equal(summary.expense, 700000);
  assert.equal(summary.net, 4300000);
  assert.equal(summary.categoryTotals['Belanja Harian'], 700000);

  const budget = computeBudgetMetrics(700000, 3500000, new Date(2026, 11, 22));
  assert.equal(budget.percentUsed, 20);
  assert.equal(budget.remaining, 2800000);
  assert.equal(budget.daysRemaining, 10);
  assert.equal(budget.safeDailyAllowance, 280000);
  assert.equal(budget.status, 'safe');
});

function transactionsOrEmpty(t: Transaction[]) {
  return t;
}

test('computeSplitBill calculates equal shares and WhatsApp summary', () => {
  const split = computeSplitBill(135000, 15000, 'Raka, Dimas', true);
  assert.equal(split.grandTotal, 150000);
  assert.equal(split.participants.length, 3);
  assert.equal(split.perPerson, 50000);
  assert.match(split.whatsappText, /Raka: Rp 50\.000/);
  assert.match(split.whatsappText, /Dimas: Rp 50\.000/);
});

test('computeFinancialHealthScore bounds score between 15 and 100', () => {
  const healthy = computeFinancialHealthScore({
    monthlyIncome: 8000000,
    monthlyExpense: 2000000,
    monthlyLimit: 3500000,
    streakDays: 7,
    bills: [],
    goals: [{ id: 'g1', name: 'Laptop', icon: '💻', targetAmount: 10000000, currentAmount: 2000000 }],
    debts: [],
    now: new Date(2026, 11, 22),
  });
  assert.ok(healthy.score >= 85 && healthy.score <= 100);
});

test('buildCsvExport escapes quotes and resolves wallet names', () => {
  const wallets: Wallet[] = [{ id: 'cash', name: 'Tunai', icon: '💵', color: '#10b981', initialBalance: 0 }];
  const txs: Transaction[] = [
    {
      id: '1',
      type: 'expense',
      amount: 15000,
      walletId: 'cash',
      category: 'Makan & Minum',
      note: 'Kopi "Susu" Gula Aren',
      timestamp: '2026-12-22T09:00',
    },
  ];
  const csv = buildCsvExport(txs, wallets);
  assert.match(csv, /"Tunai"/);
  assert.match(csv, /"Kopi ""Susu"" Gula Aren"/);
});
