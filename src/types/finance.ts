export type TransactionType = 'expense' | 'income' | 'transfer';
export type TabId = 'overview' | 'plans' | 'stats' | 'history';
export type ThemeMode = 'dark' | 'light';

export interface Wallet {
  id: string;
  name: string;
  icon: string;
  color: string;
  initialBalance: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  walletId: string;
  toWalletId?: string;
  category: string;
  note: string;
  timestamp: string; // ISO string or YYYY-MM-DDTHH:mm
}

export interface QuickShortcut {
  id: string;
  label: string;
  icon: string;
  type: 'expense' | 'income';
  amount: number;
  walletId: string;
  category: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  icon: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
}

export interface RecurringBill {
  id: string;
  name: string;
  amount: number;
  dueDay: number; // 1-31
  walletId: string;
  category: string;
  lastPaidMonth?: string; // YYYY-MM
}

export interface DebtRecord {
  id: string;
  kind: 'receivable' | 'payable'; // receivable = Piutang, payable = Utang
  person: string;
  title: string;
  amount: number;
  dueDate?: string;
  settled: boolean;
  walletId?: string;
}

export interface AppSettings {
  monthlyLimit: number;
  privacyMode: boolean;
  theme: ThemeMode;
  pinHash: string | null; // local PIN lock hash
}

export interface CatatDuitState {
  wallets: Wallet[];
  transactions: Transaction[];
  shortcuts: QuickShortcut[];
  goals: SavingsGoal[];
  bills: RecurringBill[];
  debts: DebtRecord[];
  settings: AppSettings;
}

export interface CategoryDef {
  id: string;
  label: string;
  icon: string;
  color: string;
  forType: 'expense' | 'income';
}
