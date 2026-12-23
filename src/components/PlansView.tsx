import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Handshake,
  PiggyBank,
  Plus,
  Receipt,
  Trash2,
} from 'lucide-react';
import type { DebtRecord, RecurringBill, SavingsGoal, Wallet } from '../types/finance';
import { formatRupiah, getYearMonth } from '../utils/finance';

interface PlansViewProps {
  goals: SavingsGoal[];
  bills: RecurringBill[];
  debts: DebtRecord[];
  wallets: Wallet[];
  privacyMode: boolean;
  onOpenAddGoal: () => void;
  onDepositGoal: (goal: SavingsGoal) => void;
  onDeleteGoal: (id: string) => void;
  onOpenAddBill: () => void;
  onPayBill: (bill: RecurringBill) => void;
  onDeleteBill: (id: string) => void;
  onOpenAddDebt: () => void;
  onOpenSplitBill: () => void;
  onSettleDebt: (debt: DebtRecord) => void;
  onDeleteDebt: (id: string) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getDueCountdown(dueDay: number, paid: boolean, todayDate: number): {
  text: string;
  tone: 'emerald' | 'amber' | 'rose';
} {
  if (paid) {
    return { text: 'Lunas bulan ini', tone: 'emerald' };
  }
  const diff = dueDay - todayDate;
  if (diff < 0) {
    return { text: `Terlewat ${Math.abs(diff)} hr`, tone: 'rose' };
  }
  if (diff === 0) {
    return { text: 'Jatuh tempo hari ini', tone: 'rose' };
  }
  if (diff <= 4) {
    return { text: `Jatuh tempo H-${diff}`, tone: 'amber' };
  }
  return { text: `Jatuh tempo tgl ${dueDay}`, tone: 'amber' };
}

export const PlansView: React.FC<PlansViewProps> = ({
  goals,
  bills,
  debts,
  wallets,
  privacyMode,
  onOpenAddGoal,
  onDepositGoal,
  onDeleteGoal,
  onOpenAddBill,
  onPayBill,
  onDeleteBill,
  onOpenAddDebt,
  onOpenSplitBill,
  onSettleDebt,
  onDeleteDebt,
}) => {
  const [debtFilter, setDebtFilter] = useState<'all' | 'receivable' | 'payable'>('all');
  const now = useMemo(() => new Date(), []);
  const currentMonth = useMemo(() => getYearMonth(now), [now]);
  const todayDate = now.getDate();
  const walletMap = useMemo(() => new Map(wallets.map((w) => [w.id, w])), [wallets]);

  const debtTotals = useMemo(() => {
    let receivable = 0;
    let payable = 0;
    for (const d of debts) {
      if (d.settled) continue;
      if (d.kind === 'receivable') receivable += d.amount;
      else payable += d.amount;
    }
    return { receivable, payable };
  }, [debts]);

  const filteredDebts = useMemo(() => {
    return debts.filter((d) => (debtFilter === 'all' ? true : d.kind === debtFilter));
  }, [debts, debtFilter]);

  return (
    <div className="space-y-5 animate-cd-rise">
      {/* Celengan Impian */}
      <section className="rounded-3xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0f1613] p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <PiggyBank className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-50">
                Celengan Impian
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {goals.length} target tabungan aktif
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAddGoal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Target
          </button>
        </div>

        {goals.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400 py-5 text-center">
            Belum ada target celengan. Mulai sisihkan sedikit demi sedikit untuk impianmu.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {goals.map((g) => {
              const pct =
                g.targetAmount > 0
                  ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100))
                  : 0;
              const isDone = g.currentAmount >= g.targetAmount;
              const radius = 22;
              const circumference = 2 * Math.PI * radius;
              const dashOffset = circumference * (1 - pct / 100);

              return (
                <div
                  key={g.id}
                  className="rounded-2xl bg-zinc-100/80 dark:bg-zinc-900/75 p-4 flex flex-col justify-between gap-3.5 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-900"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Circular SVG Progress Ring */}
                      <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                        <svg viewBox="0 0 56 56" className="w-full h-full -rotate-90">
                          <circle
                            cx="28"
                            cy="28"
                            r={radius}
                            fill="none"
                            stroke="currentColor"
                            className="text-zinc-200 dark:text-zinc-800"
                            strokeWidth="4.5"
                          />
                          <circle
                            cx="28"
                            cy="28"
                            r={radius}
                            fill="none"
                            stroke={isDone ? '#10b981' : '#34d399'}
                            strokeWidth="4.5"
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={dashOffset}
                            className="transition-all duration-500"
                          />
                        </svg>
                        <span className="absolute text-lg leading-none" aria-hidden="true">
                          {g.icon}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">
                          {g.name}
                        </h3>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-nums">
                          {pct}% tercapai
                          {g.deadline ? ` · ${g.deadline}` : ''}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteGoal(g.id)}
                      aria-label={`Hapus target ${g.name}`}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-end justify-between gap-3 pt-1">
                    <div className="min-w-0">
                      <div className="text-sm font-bold font-mono-nums text-emerald-600 dark:text-emerald-400">
                        {formatRupiah(g.currentAmount, { masked: privacyMode })}
                      </div>
                      <div className="text-[11px] font-mono-nums text-zinc-500 dark:text-zinc-400">
                        dari {formatRupiah(g.targetAmount, { masked: privacyMode })}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isDone}
                      onClick={() => onDepositGoal(g)}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
                    >
                      {isDone ? 'Tercapai' : '+ Nabung'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Tagihan Rutin */}
      <section className="rounded-3xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0f1613] p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <CalendarClock className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-50">
                Tagihan Rutin
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Jadwal pembayaran bulanan otomatis
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAddBill}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/50 active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Tagihan
          </button>
        </div>

        {bills.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400 py-5 text-center">
            Belum ada tagihan rutin. Tambahkan agar tidak pernah lupa tanggal jatuh tempo.
          </p>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {bills.map((bill) => {
              const paid = bill.lastPaidMonth === currentMonth;
              const wallet = walletMap.get(bill.walletId);
              const countdown = getDueCountdown(bill.dueDay, paid, todayDate);

              return (
                <div
                  key={bill.id}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      {bill.name}
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 flex flex-wrap items-center gap-1.5">
                      <span>{wallet?.name ?? bill.walletId}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          countdown.tone === 'emerald'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : countdown.tone === 'rose'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {countdown.text}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-sm font-bold font-mono-nums text-zinc-900 dark:text-zinc-100">
                      {formatRupiah(bill.amount, { masked: privacyMode })}
                    </span>
                    <button
                      type="button"
                      disabled={paid}
                      onClick={() => onPayBill(bill)}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-500 disabled:bg-zinc-200 dark:disabled:bg-zinc-800 disabled:text-zinc-500 active:scale-[0.98] transition-all whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {paid ? 'Terbayar' : 'Bayar Sekarang'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBill(bill.id)}
                      aria-label={`Hapus tagihan ${bill.name}`}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Utang & Piutang */}
      <section className="rounded-3xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0f1613] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <Handshake className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-50">
                Utang &amp; Piutang
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Pantau talangan patungan &amp; kewajiban
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenSplitBill}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 hover:border-sky-500/50 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <Receipt className="w-3.5 h-3.5 text-sky-500" />
              Split Bill
            </button>
            <button
              type="button"
              onClick={onOpenAddDebt}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Catat
            </button>
          </div>
        </div>

        {/* Summary & Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-4 text-xs">
            <span>
              Piutang aktif:{' '}
              <strong className="font-mono-nums text-emerald-600 dark:text-emerald-400">
                {formatRupiah(debtTotals.receivable, { masked: privacyMode })}
              </strong>
            </span>
            <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">
              ·
            </span>
            <span>
              Utang aktif:{' '}
              <strong className="font-mono-nums text-rose-600 dark:text-rose-400">
                {formatRupiah(debtTotals.payable, { masked: privacyMode })}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900">
            {[
              { id: 'all' as const, label: 'Semua' },
              { id: 'receivable' as const, label: 'Piutang' },
              { id: 'payable' as const, label: 'Utang' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDebtFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  debtFilter === tab.id
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredDebts.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400 py-5 text-center">
            Tidak ada catatan utang/piutang.
          </p>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {filteredDebts.map((debt) => (
              <div
                key={debt.id}
                className="py-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                      debt.settled
                        ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400'
                        : debt.kind === 'receivable'
                        ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                    }`}
                    aria-hidden="true"
                  >
                    {getInitials(debt.person)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">
                      {debt.person} — {debt.title}
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 flex flex-wrap items-center gap-1.5">
                      <span
                        className={
                          debt.kind === 'receivable'
                            ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                            : 'text-rose-600 dark:text-rose-400 font-semibold'
                        }
                      >
                        {debt.kind === 'receivable' ? 'Piutang (Menagih)' : 'Utang (Harus Bayar)'}
                      </span>
                      {debt.dueDate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-nums">Tempo {debt.dueDate}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{debt.settled ? 'Lunas' : 'Belum Lunas'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-sm font-bold font-mono-nums ${
                      debt.settled
                        ? 'line-through text-zinc-400'
                        : debt.kind === 'receivable'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatRupiah(debt.amount, { masked: privacyMode })}
                  </span>
                  {!debt.settled && (
                    <button
                      type="button"
                      onClick={() => onSettleDebt(debt)}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 active:scale-[0.98] transition-all whitespace-nowrap"
                    >
                      Tandai Lunas
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteDebt(debt.id)}
                    aria-label={`Hapus catatan ${debt.person}`}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
