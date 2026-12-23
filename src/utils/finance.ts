import type {
  DebtRecord,
  RecurringBill,
  SavingsGoal,
  Transaction,
  Wallet,
} from '../types/finance';

/**
 * Evaluates human-friendly Indonesian currency math expressions safely
 * without eval(). Supports `k`, `rb`, `ribu`, `jt`, `juta`, `m`, and
 * `+`, `-`, `*`, `/`, `×`, `÷`, `−` operators as well as thousand-dot separators.
 */
export function evaluateExpression(rawInput: string): number | null {
  if (!rawInput || typeof rawInput !== 'string') return null;

  let normalized = rawInput
    .trim()
    .toLowerCase()
    .replace(/rp/g, '')
    .replace(/×/g, '*')
    .replace(/x/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/\s+/g, '');

  if (!normalized) return null;

  // Replace Indonesian thousand-dot formatting like 15.000 or 1.500.000 (3 digits after dot)
  // while keeping decimal multipliers like 1.5jt intact.
  normalized = normalized.replace(/(\d)\.(\d{3})(?!\d)/g, '$1$2');
  // Second pass for millions like 1.500.000 -> 1500.000 -> 1500000
  while (/(\d)\.(\d{3})(?!\d)/.test(normalized)) {
    normalized = normalized.replace(/(\d)\.(\d{3})(?!\d)/g, '$1$2');
  }

  // Replace commas used as decimals (e.g. 1,5jt -> 1.5jt)
  normalized = normalized.replace(/,/g, '.');

  // Tokenize numbers (with optional unit suffix) and operators
  const tokenRegex = /(\d+(?:\.\d+)?)(jt|juta|rb|ribu|k|m)?|([+\-*/()])/g;
  const tokens: Array<number | string> = [];
  let matchedLength = 0;

  for (const match of normalized.matchAll(tokenRegex)) {
    if (match.index !== matchedLength) {
      return null; // Unexpected character present
    }
    matchedLength += match[0].length;

    if (match[1] !== undefined) {
      const base = Number(match[1]);
      if (!Number.isFinite(base)) return null;
      const unit = match[2];
      let multiplier = 1;
      if (unit === 'k' || unit === 'rb' || unit === 'ribu') multiplier = 1000;
      else if (unit === 'jt' || unit === 'juta' || unit === 'm') multiplier = 1_000_000;
      tokens.push(base * multiplier);
    } else if (match[3] !== undefined) {
      tokens.push(match[3]);
    }
  }

  if (matchedLength !== normalized.length || tokens.length === 0) {
    return null;
  }

  // Shunting-yard / recursive descent evaluator
  let pos = 0;

  function parseExpr(): number | null {
    let left = parseTerm();
    if (left === null) return null;
    while (pos < tokens.length && (tokens[pos] === '+' || tokens[pos] === '-')) {
      const op = tokens[pos++];
      const right = parseTerm();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number | null {
    let left = parseFactor();
    if (left === null) return null;
    while (pos < tokens.length && (tokens[pos] === '*' || tokens[pos] === '/')) {
      const op = tokens[pos++];
      const right = parseFactor();
      if (right === null) return null;
      if (op === '/') {
        if (right === 0) return null;
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  }

  function parseFactor(): number | null {
    const tok = tokens[pos];
    if (tok === undefined) return null;
    if (tok === '-') {
      pos++;
      const val = parseFactor();
      return val === null ? null : -val;
    }
    if (tok === '+') {
      pos++;
      return parseFactor();
    }
    if (tok === '(') {
      pos++;
      const val = parseExpr();
      if (val === null || tokens[pos] !== ')') return null;
      pos++;
      return val;
    }
    if (typeof tok === 'number') {
      pos++;
      return tok;
    }
    return null;
  }

  const result = parseExpr();
  if (result === null || pos !== tokens.length || !Number.isFinite(result)) {
    return null;
  }
  return Math.round(result);
}

export function formatRupiah(
  amount: number,
  opts: { signed?: boolean; compact?: boolean; masked?: boolean } = {}
): string {
  if (opts.masked) {
    return opts.signed ? 'Rp ••••••' : 'Rp ••••••';
  }

  const abs = Math.round(Math.abs(amount));
  const prefix = opts.signed
    ? amount > 0
      ? '+'
      : amount < 0
      ? '-'
      : ''
    : amount < 0
    ? '-'
    : '';

  if (opts.compact && abs >= 1_000_000) {
    const jt = (abs / 1_000_000).toFixed(abs % 1_000_000 === 0 ? 0 : 1).replace('.', ',');
    return `${prefix}Rp ${jt} jt`;
  }

  const formatted = new Intl.NumberFormat('id-ID').format(abs);
  return `${prefix}Rp ${formatted}`;
}

export function getYearMonth(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getLocalDateKey(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeWalletBalances(
  wallets: Wallet[],
  transactions: Transaction[]
): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const w of wallets) {
    balances[w.id] = w.initialBalance || 0;
  }
  for (const tx of transactions) {
    if (tx.type === 'income') {
      balances[tx.walletId] = (balances[tx.walletId] ?? 0) + tx.amount;
    } else if (tx.type === 'expense') {
      balances[tx.walletId] = (balances[tx.walletId] ?? 0) - tx.amount;
    } else if (tx.type === 'transfer') {
      balances[tx.walletId] = (balances[tx.walletId] ?? 0) - tx.amount;
      if (tx.toWalletId) {
        balances[tx.toWalletId] = (balances[tx.toWalletId] ?? 0) + tx.amount;
      }
    }
  }
  return balances;
}

export function computeMonthlySummary(
  transactions: Transaction[],
  yearMonth: string
): {
  income: number;
  expense: number;
  net: number;
  categoryTotals: Record<string, number>;
} {
  let income = 0;
  let expense = 0;
  const categoryTotals: Record<string, number> = {};

  for (const tx of transactions) {
    if (getYearMonth(tx.timestamp) !== yearMonth) continue;
    if (tx.type === 'income') {
      income += tx.amount;
    } else if (tx.type === 'expense') {
      expense += tx.amount;
      categoryTotals[tx.category] = (categoryTotals[tx.category] ?? 0) + tx.amount;
    }
  }

  return {
    income,
    expense,
    net: income - expense,
    categoryTotals,
  };
}

export function computeBudgetMetrics(
  monthlyExpense: number,
  monthlyLimit: number,
  now: Date = new Date()
): {
  percentUsed: number;
  remaining: number;
  daysRemaining: number;
  safeDailyAllowance: number;
  status: 'safe' | 'warning' | 'danger';
} {
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysRemaining = Math.max(1, daysInMonth - now.getDate() + 1);
  const remaining = Math.max(0, monthlyLimit - monthlyExpense);
  const percentUsed = monthlyLimit > 0 ? Math.min(999, Math.round((monthlyExpense / monthlyLimit) * 100)) : 0;
  const safeDailyAllowance = Math.floor(remaining / daysRemaining);

  let status: 'safe' | 'warning' | 'danger' = 'safe';
  if (percentUsed >= 90 || monthlyExpense > monthlyLimit) status = 'danger';
  else if (percentUsed >= 70) status = 'warning';

  return {
    percentUsed,
    remaining,
    daysRemaining,
    safeDailyAllowance,
    status,
  };
}

export function computeStreakDays(transactions: Transaction[], now: Date = new Date()): number {
  if (transactions.length === 0) return 1;
  const activeDates = new Set(transactions.map((t) => getLocalDateKey(t.timestamp)));
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // If no transaction today yet, start checking from yesterday so streak isn't broken mid-day
  if (!activeDates.has(getLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  while (activeDates.has(getLocalDateKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return Math.max(1, streak);
}

export function computeSevenDayFlow(
  transactions: Transaction[],
  now: Date = new Date()
): Array<{ dateKey: string; dayLabel: string; income: number; expense: number }> {
  const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const result: Array<{ dateKey: string; dayLabel: string; income: number; expense: number }> = [];

  const buckets = new Map<string, { income: number; expense: number }>();
  for (const tx of transactions) {
    const key = getLocalDateKey(tx.timestamp);
    if (!key) continue;
    const entry = buckets.get(key) ?? { income: 0, expense: 0 };
    if (tx.type === 'income') entry.income += tx.amount;
    else if (tx.type === 'expense') entry.expense += tx.amount;
    buckets.set(key, entry);
  }

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const key = getLocalDateKey(d);
    const val = buckets.get(key) ?? { income: 0, expense: 0 };
    result.push({
      dateKey: key,
      dayLabel: dayNames[d.getDay()],
      income: val.income,
      expense: val.expense,
    });
  }

  return result;
}

export function computeFinancialHealthScore(params: {
  monthlyIncome: number;
  monthlyExpense: number;
  monthlyLimit: number;
  streakDays: number;
  bills: RecurringBill[];
  goals: SavingsGoal[];
  debts: DebtRecord[];
  now?: Date;
}): {
  score: number;
  label: string;
  advice: string;
  savingsRate: number;
  budgetUsagePct: number;
} {
  const now = params.now ?? new Date();
  const currentMonth = getYearMonth(now);
  const { monthlyIncome, monthlyExpense, monthlyLimit, streakDays, bills, goals, debts } = params;

  let score = 65;

  // Budget adherence (up to +20 or -25)
  const budgetUsagePct = monthlyLimit > 0 ? Math.round((monthlyExpense / monthlyLimit) * 100) : 0;
  if (monthlyExpense === 0 && monthlyIncome === 0) {
    score = 70;
  } else {
    if (budgetUsagePct <= 60) score += 15;
    else if (budgetUsagePct <= 85) score += 8;
    else if (budgetUsagePct <= 100) score -= 5;
    else score -= 22;

    // Savings rate (income vs expense)
    if (monthlyIncome > 0) {
      const rate = (monthlyIncome - monthlyExpense) / monthlyIncome;
      if (rate >= 0.3) score += 15;
      else if (rate >= 0.15) score += 8;
      else if (rate < 0) score -= 12;
    }
  }

  // Consistency & planning bonus
  if (streakDays >= 5) score += 4;
  if (goals.length > 0) score += 3;

  // Overdue unpaid bills penalty
  const overdueBills = bills.filter(
    (b) => b.lastPaidMonth !== currentMonth && now.getDate() > b.dueDay
  ).length;
  score -= overdueBills * 5;

  // Unpaid payable debts slight weight
  const unpaidPayables = debts.filter((d) => !d.settled && d.kind === 'payable').length;
  score -= Math.min(10, unpaidPayables * 3);

  score = Math.max(15, Math.min(100, Math.round(score)));

  const savingsRate =
    monthlyIncome > 0
      ? Math.round(((monthlyIncome - monthlyExpense) / monthlyIncome) * 100)
      : 0;

  let label = 'Arus Kas Cukup Sehat';
  let advice = 'Pengeluaran masih dalam batas wajar, pertahankan jatah harianmu.';
  if (score >= 85) {
    label = 'Arus Kas Sangat Sehat';
    advice = 'Rasio tabungan dan kedisiplinan anggaranmu sangat solid bulan ini.';
  } else if (score < 55) {
    label = 'Perlu Perhatian Segera';
    advice = 'Pengeluaran mendekati atau melewati limit. Kurangi transaksi non-esensial.';
  } else if (overdueBills > 0) {
    label = 'Ada Tagihan Jatuh Tempo';
    advice = `Segera lunasi ${overdueBills} tagihan rutin yang melewati tanggal jatuh tempo.`;
  }

  return { score, label, advice, savingsRate, budgetUsagePct };
}

export function computeSplitBill(
  totalBill: number,
  taxOrShipping: number,
  friendsRaw: string,
  includeSelf: boolean = true
): {
  grandTotal: number;
  participants: string[];
  perPerson: number;
  whatsappText: string;
} {
  const cleanBill = Math.max(0, Math.round(totalBill || 0));
  const cleanTax = Math.max(0, Math.round(taxOrShipping || 0));
  const grandTotal = cleanBill + cleanTax;

  const friends = friendsRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const participants = includeSelf ? ['Kamu', ...friends] : friends;
  const count = Math.max(1, participants.length);
  const perPerson = Math.ceil(grandTotal / count);

  const lines = [
    `*Patungan Catat Duit*`,
    `Total Tagihan: ${formatRupiah(grandTotal)} (termasuk pajak/ongkir ${formatRupiah(cleanTax)})`,
    `Dibagi ${count} orang: *${formatRupiah(perPerson)} / orang*`,
    '',
    ...friends.map((f) => `• ${f}: ${formatRupiah(perPerson)}`),
  ];

  return {
    grandTotal,
    participants,
    perPerson,
    whatsappText: lines.join('\n'),
  };
}

export function buildCsvExport(transactions: Transaction[], wallets: Wallet[]): string {
  const walletMap = new Map(wallets.map((w) => [w.id, w.name]));
  const escape = (val: string | number) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };

  const header = ['Tanggal', 'Tipe', 'Nominal', 'Dompet', 'Dompet Tujuan', 'Kategori', 'Catatan'].join(',');
  const rows = transactions.map((tx) =>
    [
      escape(tx.timestamp),
      escape(tx.type),
      tx.amount,
      escape(walletMap.get(tx.walletId) ?? tx.walletId),
      escape(tx.toWalletId ? walletMap.get(tx.toWalletId) ?? tx.toWalletId : ''),
      escape(tx.category),
      escape(tx.note),
    ].join(',')
  );

  return [header, ...rows].join('\n');
}
