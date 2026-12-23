import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Copy,
  Flame,
  Pencil,
  PiggyBank,
  Plus,
  Receipt,
  Sparkles,
  Target,
  Trash2,
  Zap,
} from 'lucide-react';
import type {
  DebtRecord,
  QuickShortcut,
  RecurringBill,
  SavingsGoal,
  TabId,
  Transaction,
  Wallet,
} from '../types/finance';
import {
  computeBudgetMetrics,
  computeMonthlySummary,
  computeSevenDayFlow,
  computeStreakDays,
  computeWalletBalances,
  formatRupiah,
  getYearMonth,
} from '../utils/finance';
import { AnimatedRupiah } from './AnimatedNumber';
import { CategoryIcon } from './CategoryIcon';

interface OverviewViewProps {
  wallets: Wallet[];
  transactions: Transaction[];
  shortcuts: QuickShortcut[];
  goals: SavingsGoal[];
  bills: RecurringBill[];
  debts: DebtRecord[];
  monthlyLimit: number;
  privacyMode: boolean;
  onTriggerShortcut: (shortcut: QuickShortcut) => void;
  onDeleteShortcut: (id: string) => void;
  onOpenShortcutModal: () => void;
  onOpenSplitBill: () => void;
  onStartTransfer: () => void;
  onStartIncome: () => void;
  onUpdateLimit: (newLimit: number) => void;
  onNavigateTab: (tab: TabId) => void;
  onEditTx: (tx: Transaction) => void;
  onDuplicateTx: (tx: Transaction) => void;
  onDeleteTx: (id: string) => void;
  onLoadDemo: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  wallets,
  transactions,
  shortcuts,
  goals,
  bills,
  debts,
  monthlyLimit,
  privacyMode,
  onTriggerShortcut,
  onDeleteShortcut,
  onOpenShortcutModal,
  onOpenSplitBill,
  onStartTransfer,
  onStartIncome,
  onUpdateLimit,
  onNavigateTab,
  onEditTx,
  onDuplicateTx,
  onDeleteTx,
  onLoadDemo,
}) => {
  const [editingLimit, setEditingLimit] = useState(false);
  const [limitDraft, setLimitDraft] = useState(String(monthlyLimit));

  const now = useMemo(() => new Date(), []);
  const currentMonth = useMemo(() => getYearMonth(now), [now]);

  const walletBalances = useMemo(
    () => computeWalletBalances(wallets, transactions),
    [wallets, transactions]
  );

  const totalBalance = useMemo(
    () => Object.values(walletBalances).reduce((acc, v) => acc + v, 0),
    [walletBalances]
  );

  const monthlySummary = useMemo(
    () => computeMonthlySummary(transactions, currentMonth),
    [transactions, currentMonth]
  );

  const budget = useMemo(
    () => computeBudgetMetrics(monthlySummary.expense, monthlyLimit, now),
    [monthlySummary.expense, monthlyLimit, now]
  );

  const streakDays = useMemo(() => computeStreakDays(transactions, now), [transactions, now]);
  const sevenDayFlow = useMemo(() => computeSevenDayFlow(transactions, now), [transactions, now]);

  // Cumulative 7-day net trajectory sparkline points
  const sparkline = useMemo(() => {
    const nets = sevenDayFlow.map((d) => d.income - d.expense);
    const cumulative: number[] = [];
    let running = 0;
    for (const n of nets) {
      running += n;
      cumulative.push(running);
    }
    const min = Math.min(...cumulative);
    const max = Math.max(...cumulative, min + 1);
    const range = Math.max(1, max - min);
    const w = 180;
    const h = 48;
    const pts = cumulative.map((val, idx) => {
      const x = (idx / Math.max(1, cumulative.length - 1)) * w;
      const y = h - 6 - ((val - min) / range) * (h - 12);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return {
      line: `M ${pts.join(' L ')}`,
      area: `M 0,${h} L ${pts.join(' L ')} L ${w},${h} Z`,
      hasActivity: transactions.length > 0,
    };
  }, [sevenDayFlow, transactions.length]);

  const insightText = useMemo(() => {
    if (transactions.length === 0) {
      return 'Mulai catat pemasukan pertama atau muat data contoh untuk melihat tren arus kas dan radar anggaran.';
    }
    const entries = Object.entries(monthlySummary.categoryTotals).sort((a, b) => b[1] - a[1]);
    if (entries.length > 0) {
      const [topCat, topVal] = entries[0];
      const share =
        monthlySummary.expense > 0 ? Math.round((topVal / monthlySummary.expense) * 100) : 0;
      if (budget.status === 'danger') {
        return `Limit bulan ini terpakai ${budget.percentUsed}%. Pos terbesar ada di ${topCat} (${share}%).`;
      }
      return `Pos pengeluaran utama bulan ini: ${topCat} sebesar ${formatRupiah(topVal, {
        masked: privacyMode,
      })} (${share}% dari total keluar).`;
    }
    return `Surplus bulan ini tercatat ${formatRupiah(monthlySummary.income, {
      masked: privacyMode,
    })}. Pengeluaran masih Rp 0.`;
  }, [transactions.length, monthlySummary, budget, privacyMode]);

  const activeDebtsCount = useMemo(() => debts.filter((d) => !d.settled).length, [debts]);
  const unpaidBills = useMemo(
    () => bills.filter((b) => b.lastPaidMonth !== currentMonth),
    [bills, currentMonth]
  );

  const recentTxs = useMemo(() => {
    return [...transactions]
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 6);
  }, [transactions]);

  const walletMap = useMemo(() => new Map(wallets.map((w) => [w.id, w])), [wallets]);

  const handleSaveLimit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(limitDraft.replace(/\D/g, ''));
    if (Number.isFinite(parsed) && parsed > 0) {
      onUpdateLimit(parsed);
      setEditingLimit(false);
    }
  };

  // Semi-circular radial gauge SVG geometry
  const gaugeRadius = 56;
  const gaugeArc = Math.PI * gaugeRadius;
  const gaugeFill = Math.min(100, budget.percentUsed) / 100;
  const gaugeDashOffset = gaugeArc * (1 - gaugeFill);

  return (
    <div className="space-y-5 animate-cd-rise">
      {/* Signature Wealth Vault Hero Card */}
      <section className="relative overflow-hidden rounded-3xl border border-zinc-200 dark:border-emerald-950/80 bg-white dark:bg-[#0d1512] p-6 sm:p-7">
        {/* Subtle atmospheric radial sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-emerald-500/10 dark:bg-emerald-500/12 blur-3xl"
        />

        <div className="relative flex flex-col sm:flex-row sm:items-start justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <span>Total Kekayaan Bersih</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                <Flame className="w-3.5 h-3.5" />
                {streakDays} Hari Beruntun
              </span>
            </div>

            <div className="text-3xl sm:text-4xl lg:text-[42px] font-display font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 leading-none">
              <AnimatedRupiah value={totalBalance} masked={privacyMode} />
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs">
              <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                <ArrowDownLeft className="w-3.5 h-3.5" />
                Masuk{' '}
                <AnimatedRupiah
                  value={monthlySummary.income}
                  signed
                  masked={privacyMode}
                />
              </span>
              <span aria-hidden="true" className="hidden sm:inline text-zinc-300 dark:text-zinc-700">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-semibold">
                <ArrowUpRight className="w-3.5 h-3.5" />
                Keluar{' '}
                <AnimatedRupiah
                  value={monthlySummary.expense > 0 ? -monthlySummary.expense : 0}
                  signed={monthlySummary.expense > 0}
                  masked={privacyMode}
                />
              </span>
            </div>
          </div>

          {/* Inline 7-Day Net Sparkline + Quick Action Triggers */}
          <div className="flex flex-col sm:items-end justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenSplitBill}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-900/90 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/50 active:scale-[0.98] transition-all whitespace-nowrap"
              >
                <Receipt className="w-3.5 h-3.5 text-sky-500" />
                Split Bill
              </button>
              <button
                type="button"
                onClick={onStartTransfer}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20 active:scale-[0.98] transition-all whitespace-nowrap"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                Pindah Saldo
              </button>
            </div>

            {sparkline.hasActivity && (
              <div className="hidden sm:flex items-center gap-2.5">
                <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                  Tren 7 hari
                </span>
                <svg
                  width="150"
                  height="40"
                  viewBox="0 0 180 48"
                  className="overflow-visible"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="cd-spark-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d={sparkline.area} fill="url(#cd-spark-fill)" />
                  <path
                    d={sparkline.line}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            )}
          </div>
        </div>

        {/* Empty State Onboarding Prompt */}
        {transactions.length === 0 && (
          <div className="relative mt-5 flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border border-dashed border-emerald-500/35 bg-emerald-500/[0.04]">
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300">
              Saldo awal masih <strong className="font-mono-nums">Rp 0</strong>. Catat pemasukan
              pertamamu atau muat data contoh untuk melihat seluruh grafik dan analisis.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onStartIncome}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 active:scale-[0.98] transition-all whitespace-nowrap"
              >
                + Pemasukan
              </button>
              <button
                type="button"
                onClick={onLoadDemo}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-200/80 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-300 dark:hover:bg-zinc-700 active:scale-[0.98] transition-all whitespace-nowrap"
              >
                Muat Data Contoh
              </button>
            </div>
          </div>
        )}

        {/* Wallets Strip */}
        <div className="relative mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {wallets.map((w) => {
            const bal = walletBalances[w.id] ?? 0;
            const sharePct =
              totalBalance > 0 && bal > 0 ? Math.round((bal / totalBalance) * 100) : 0;
            return (
              <div
                key={w.id}
                className="rounded-2xl bg-zinc-100/80 dark:bg-zinc-900/75 px-4 py-3.5 space-y-2 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-900"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-medium text-zinc-600 dark:text-zinc-400 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: w.color }}
                      aria-hidden="true"
                    />
                    <span aria-hidden="true">{w.icon}</span>
                    <span className="truncate">{w.name}</span>
                  </div>
                  {totalBalance > 0 && (
                    <span className="font-mono-nums text-[11px] text-zinc-400 dark:text-zinc-500">
                      {sharePct}%
                    </span>
                  )}
                </div>
                <div className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  <AnimatedRupiah value={bal} masked={privacyMode} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bento Row: Budget Radial Gauge + 1-Tap Shortcuts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Budget Semi-Circular Gauge */}
        <section className="rounded-3xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0f1613] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="inline-flex items-center gap-2 font-display text-sm font-bold text-zinc-900 dark:text-zinc-100">
              <Target className="w-4 h-4 text-rose-500" aria-hidden="true" />
              Limit Pengeluaran
            </h3>
            <button
              type="button"
              onClick={() => {
                setLimitDraft(String(monthlyLimit));
                setEditingLimit((v) => !v);
              }}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 transition-colors whitespace-nowrap"
            >
              {editingLimit ? 'Batal' : 'Atur Target'}
            </button>
          </div>

          {editingLimit && (
            <form onSubmit={handleSaveLimit} className="flex items-center gap-2">
              <input
                type="number"
                min={10000}
                step={50000}
                aria-label="Nominal limit pengeluaran bulanan"
                value={limitDraft}
                onChange={(e) => setLimitDraft(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl text-sm font-mono-nums bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 transition-colors whitespace-nowrap"
              >
                Simpan
              </button>
            </form>
          )}

          <div className="flex items-center gap-5 my-auto">
            <div className="relative w-32 h-20 shrink-0 flex items-end justify-center">
              <svg viewBox="0 0 140 80" className="w-full h-full overflow-visible">
                <path
                  d="M 14 70 A 56 56 0 0 1 126 70"
                  fill="none"
                  stroke="currentColor"
                  className="text-zinc-100 dark:text-zinc-800"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                <path
                  d="M 14 70 A 56 56 0 0 1 126 70"
                  fill="none"
                  stroke={
                    budget.status === 'danger'
                      ? '#f43f5e'
                      : budget.status === 'warning'
                      ? '#f59e0b'
                      : '#10b981'
                  }
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={gaugeArc}
                  strokeDashoffset={gaugeDashOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute bottom-1 text-center">
                <div className="text-lg font-display font-extrabold font-mono-nums text-zinc-900 dark:text-zinc-50 leading-none">
                  {budget.percentUsed}%
                </div>
                <div className="text-[10px] text-zinc-400 dark:text-zinc-500 mt-0.5">terpakai</div>
              </div>
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                Terpakai{' '}
                <strong className="font-mono-nums text-zinc-900 dark:text-zinc-100">
                  {formatRupiah(monthlySummary.expense, { masked: privacyMode })}
                </strong>
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                Target{' '}
                <span className="font-mono-nums text-zinc-700 dark:text-zinc-300">
                  {formatRupiah(monthlyLimit, { masked: privacyMode })}
                </span>
              </div>
              <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 pt-1">
                Jatah aman{' '}
                <span className="font-mono-nums">
                  {formatRupiah(budget.safeDailyAllowance, { masked: privacyMode })}/hari
                </span>{' '}
                <span className="text-zinc-400 font-normal">({budget.daysRemaining} hr lagi)</span>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 text-xs text-zinc-500 dark:text-zinc-400 flex items-center justify-between gap-2">
            <span>Sisa anggaran bulan ini</span>
            <strong className="font-mono-nums text-zinc-900 dark:text-zinc-100">
              {formatRupiah(budget.remaining, { masked: privacyMode })}
            </strong>
          </div>
        </section>

        {/* Catat Cepat 1-Tap + Smart Insight */}
        <section className="rounded-3xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0f1613] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="inline-flex items-center gap-2 font-display text-sm font-bold text-zinc-900 dark:text-zinc-100">
              <Zap className="w-4 h-4 text-amber-500" aria-hidden="true" />
              Catat Cepat 1-Tap
            </h3>
            <button
              type="button"
              onClick={onOpenShortcutModal}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Shortcut
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {shortcuts.map((sc) => (
              <div key={sc.id} className="group relative">
                <button
                  type="button"
                  onClick={() => onTriggerShortcut(sc)}
                  className="w-full text-left flex items-center gap-2.5 px-3 py-2.5 rounded-2xl bg-zinc-100/80 dark:bg-zinc-900/75 hover:bg-zinc-100 dark:hover:bg-zinc-900 active:scale-[0.98] transition-all"
                >
                  <span className="text-lg shrink-0" aria-hidden="true">
                    {sc.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {sc.label}
                    </div>
                    <div
                      className={`text-[11px] font-mono-nums font-semibold ${
                        sc.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {sc.type === 'income' ? '+' : '-'}
                      {formatRupiah(sc.amount, { masked: privacyMode })}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteShortcut(sc.id)}
                  aria-label={`Hapus shortcut ${sc.label}`}
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-zinc-800 text-zinc-200 flex items-center justify-center text-[10px] hover:bg-rose-600 transition-opacity"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2.5 pt-2 border-t border-zinc-100 dark:border-zinc-800/80 text-xs text-zinc-500 dark:text-zinc-400">
            <Sparkles className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">{insightText}</p>
          </div>
        </section>
      </div>

      {/* Radar Rencana Preview */}
      <section className="rounded-3xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0f1613] p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-100">
            Radar Rencana &amp; Tagihan
          </h3>
          <button
            type="button"
            onClick={() => onNavigateTab('plans')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
          >
            Kelola
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {goals.length === 0 && bills.length === 0 && activeDebtsCount === 0 ? (
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 py-1">
            Belum ada rencana aktif. Atur target tabungan, tagihan rutin, atau catatan patungan di
            menu <strong>Rencana</strong>.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl bg-zinc-100/80 dark:bg-zinc-900/75 p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <PiggyBank className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs text-zinc-500 dark:text-zinc-400">Celengan Aktif</div>
                <div className="text-base font-bold font-mono-nums text-zinc-900 dark:text-zinc-100">
                  {goals.length} Target
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-zinc-100/80 dark:bg-zinc-900/75 p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <CalendarClock className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs text-zinc-500 dark:text-zinc-400">Tagihan Bulan Ini</div>
                <div className="text-base font-bold font-mono-nums text-amber-600 dark:text-amber-400">
                  {unpaidBills.length} Belum Lunas
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-zinc-100/80 dark:bg-zinc-900/75 p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <Receipt className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs text-zinc-500 dark:text-zinc-400">Utang / Piutang</div>
                <div className="text-base font-bold font-mono-nums text-sky-600 dark:text-sky-400">
                  {activeDebtsCount} Aktif
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Transaksi Terbaru */}
      <section className="rounded-3xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0f1613] p-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-100">
            Transaksi Terbaru ({transactions.length})
          </h3>
          <button
            type="button"
            onClick={() => onNavigateTab('history')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
          >
            Lihat Semua
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentTxs.length === 0 ? (
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 py-5 text-center">
            Belum ada catatan transaksi. Mulai catat melalui panel Catat Cepat.
          </p>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {recentTxs.map((tx) => {
              const wallet = walletMap.get(tx.walletId);
              const toWallet = tx.toWalletId ? walletMap.get(tx.toWalletId) : null;
              const dateLabel = tx.timestamp.replace('T', ' · ');
              const title = tx.note || tx.category;

              return (
                <div
                  key={tx.id}
                  className="py-3 flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CategoryIcon category={tx.category} type={tx.type} />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {title}
                      </div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5 truncate">
                        <span>{tx.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {wallet?.name ?? tx.walletId}
                          {toWallet ? ` → ${toWallet.name}` : ''}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-nums">{dateLabel}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-sm font-bold font-mono-nums ${
                        tx.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : tx.type === 'expense'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-sky-600 dark:text-sky-400'
                      }`}
                    >
                      {tx.type === 'income'
                        ? formatRupiah(tx.amount, { signed: true, masked: privacyMode })
                        : tx.type === 'expense'
                        ? formatRupiah(-tx.amount, { signed: true, masked: privacyMode })
                        : formatRupiah(tx.amount, { masked: privacyMode })}
                    </span>

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => onEditTx(tx)}
                        aria-label={`Edit transaksi ${title}`}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateTx(tx)}
                        aria-label={`Duplikat transaksi ${title}`}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTx(tx.id)}
                        aria-label={`Hapus transaksi ${title}`}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
