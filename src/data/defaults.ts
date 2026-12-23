import type {
  CatatDuitState,
  CategoryDef,
  QuickShortcut,
  Wallet,
} from '../types/finance';

export const DEFAULT_WALLETS: Wallet[] = [
  { id: 'tunai', name: 'Tunai', icon: '💵', color: '#10b981', initialBalance: 0 },
  { id: 'rekening', name: 'Rekening', icon: '🏦', color: '#0ea5e9', initialBalance: 0 },
  { id: 'ewallet', name: 'E-Wallet', icon: '📱', color: '#8b5cf6', initialBalance: 0 },
];

export const DEFAULT_SHORTCUTS: QuickShortcut[] = [
  {
    id: 'sc-kopi',
    label: 'Kopi Susu',
    icon: '☕',
    type: 'expense',
    amount: 15000,
    walletId: 'ewallet',
    category: 'Makan & Minum',
  },
  {
    id: 'sc-parkir',
    label: 'Parkir Motor',
    icon: '🅿️',
    type: 'expense',
    amount: 2000,
    walletId: 'tunai',
    category: 'Transport & Bensin',
  },
  {
    id: 'sc-makan',
    label: 'Makan Siang',
    icon: '🍱',
    type: 'expense',
    amount: 25000,
    walletId: 'tunai',
    category: 'Makan & Minum',
  },
  {
    id: 'sc-bensin',
    label: 'Isi Bensin',
    icon: '⛽',
    type: 'expense',
    amount: 30000,
    walletId: 'tunai',
    category: 'Transport & Bensin',
  },
];

export const CATEGORIES: CategoryDef[] = [
  // Expense categories
  { id: 'Makan & Minum', label: 'Makan & Minum', icon: '🍔', color: '#f59e0b', forType: 'expense' },
  { id: 'Transport & Bensin', label: 'Transport & Bensin', icon: '⛽', color: '#3b82f6', forType: 'expense' },
  { id: 'Belanja Harian', label: 'Belanja Harian', icon: '🛒', color: '#ec4899', forType: 'expense' },
  { id: 'Tagihan & Kuota', label: 'Tagihan & Kuota', icon: '⚡', color: '#eab308', forType: 'expense' },
  { id: 'Hiburan & Game', label: 'Hiburan & Game', icon: '🎮', color: '#8b5cf6', forType: 'expense' },
  { id: 'Kesehatan', label: 'Kesehatan', icon: '💊', color: '#ef4444', forType: 'expense' },
  { id: 'Lainnya', label: 'Lainnya', icon: '📦', color: '#64748b', forType: 'expense' },

  // Income categories
  { id: 'Gaji', label: 'Gaji', icon: '💼', color: '#10b981', forType: 'income' },
  { id: 'Freelance', label: 'Freelance', icon: '💻', color: '#06b6d4', forType: 'income' },
  { id: 'Bonus & Hadiah', label: 'Bonus & Hadiah', icon: '🎁', color: '#f97316', forType: 'income' },
  { id: 'Investasi', label: 'Investasi', icon: '📈', color: '#22c55e', forType: 'income' },
  { id: 'Pemasukan Lain', label: 'Pemasukan Lain', icon: '✨', color: '#6366f1', forType: 'income' },
];

export function getCategoryDef(name: string): CategoryDef {
  return (
    CATEGORIES.find((c) => c.id === name) ?? {
      id: name,
      label: name,
      icon: '📦',
      color: '#64748b',
      forType: 'expense',
    }
  );
}

export function createInitialState(): CatatDuitState {
  return {
    wallets: DEFAULT_WALLETS,
    transactions: [],
    shortcuts: DEFAULT_SHORTCUTS,
    goals: [],
    bills: [],
    debts: [],
    settings: {
      monthlyLimit: 3500000,
      privacyMode: false,
      theme: 'dark',
      pinHash: null,
    },
  };
}

export function createDemoState(now: Date = new Date()): CatatDuitState {
  const isoAt = (daysAgo: number, hour: number, minute: number) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, hour, minute);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${y}-${m}-${day}T${hh}:${mm}`;
  };

  return {
    wallets: DEFAULT_WALLETS,
    transactions: [
      {
        id: 'demo-tx-1',
        type: 'income',
        amount: 6500000,
        walletId: 'rekening',
        category: 'Gaji',
        note: 'Gaji bulanan kantor',
        timestamp: isoAt(6, 9, 0),
      },
      {
        id: 'demo-tx-2',
        type: 'transfer',
        amount: 750000,
        walletId: 'rekening',
        toWalletId: 'ewallet',
        category: 'Pindah Saldo',
        note: 'Top up saldo QRIS & GoPay',
        timestamp: isoAt(5, 11, 20),
      },
      {
        id: 'demo-tx-3',
        type: 'transfer',
        amount: 400000,
        walletId: 'rekening',
        toWalletId: 'tunai',
        category: 'Pindah Saldo',
        note: 'Tarik tunai ATM',
        timestamp: isoAt(4, 14, 10),
      },
      {
        id: 'demo-tx-4',
        type: 'expense',
        amount: 185000,
        walletId: 'rekening',
        category: 'Belanja Harian',
        note: 'Belanja kebutuhan dapur mingguan',
        timestamp: isoAt(3, 18, 30),
      },
      {
        id: 'demo-tx-5',
        type: 'expense',
        amount: 150000,
        walletId: 'ewallet',
        category: 'Tagihan & Kuota',
        note: 'Paket data internet 1 bulan',
        timestamp: isoAt(2, 10, 15),
      },
      {
        id: 'demo-tx-6',
        type: 'income',
        amount: 850000,
        walletId: 'rekening',
        category: 'Freelance',
        note: 'Desain landing page klien',
        timestamp: isoAt(1, 16, 40),
      },
      {
        id: 'demo-tx-7',
        type: 'expense',
        amount: 32000,
        walletId: 'ewallet',
        category: 'Makan & Minum',
        note: 'Kopi susu & roti pagi',
        timestamp: isoAt(0, 8, 45),
      },
      {
        id: 'demo-tx-8',
        type: 'expense',
        amount: 45000,
        walletId: 'tunai',
        category: 'Transport & Bensin',
        note: 'Isi Pertamax full tank',
        timestamp: isoAt(0, 12, 15),
      },
    ],
    shortcuts: DEFAULT_SHORTCUTS,
    goals: [
      {
        id: 'demo-goal-1',
        name: 'Dana Darurat 6 Bulan',
        icon: '🛡️',
        targetAmount: 15000000,
        currentAmount: 5250000,
        deadline: '2027-06-30',
      },
      {
        id: 'demo-goal-2',
        name: 'Liburan ke Bali',
        icon: '✈️',
        targetAmount: 4500000,
        currentAmount: 1800000,
        deadline: '2027-03-15',
      },
    ],
    bills: [
      {
        id: 'demo-bill-1',
        name: 'WiFi Rumah Biznet',
        amount: 375000,
        dueDay: 25,
        walletId: 'rekening',
        category: 'Tagihan & Kuota',
      },
      {
        id: 'demo-bill-2',
        name: 'Listrik Token PLN',
        amount: 250000,
        dueDay: 28,
        walletId: 'ewallet',
        category: 'Tagihan & Kuota',
      },
    ],
    debts: [
      {
        id: 'demo-debt-1',
        kind: 'receivable',
        person: 'Raka',
        title: 'Patungan Makan Malam Ramen',
        amount: 55000,
        dueDate: isoAt(-3, 0, 0).slice(0, 10),
        settled: false,
        walletId: 'ewallet',
      },
      {
        id: 'demo-debt-2',
        kind: 'receivable',
        person: 'Dimas',
        title: 'Patungan Makan Malam Ramen',
        amount: 55000,
        dueDate: isoAt(-3, 0, 0).slice(0, 10),
        settled: false,
        walletId: 'ewallet',
      },
    ],
    settings: {
      monthlyLimit: 3500000,
      privacyMode: false,
      theme: 'dark',
      pinHash: null,
    },
  };
}
