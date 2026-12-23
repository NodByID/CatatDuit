import React, { useMemo, useState } from 'react';
import { BarChart3, HeartPulse, Image as ImageIcon, PieChart } from 'lucide-react';
import { getCategoryDef } from '../data/defaults';
import type { DebtRecord, RecurringBill, SavingsGoal, Transaction } from '../types/finance';
import {
  computeFinancialHealthScore,
  computeMonthlySummary,
  computeSevenDayFlow,
  computeStreakDays,
  formatRupiah,
  getYearMonth,
} from '../utils/finance';
import { AnimatedRupiah } from './AnimatedNumber';
import { CategoryIcon } from './CategoryIcon';

interface StatsViewProps {
  transactions: Transaction[];
  monthlyLimit: number;
  bills: RecurringBill[];
  goals: SavingsGoal[];
  debts: DebtRecord[];
  privacyMode: boolean;
  onOpenRecapCard: () => void;
}

export const StatsView: React.FC<StatsViewProps> = ({
  transactions,
  monthlyLimit,
  bills,
  goals,
  debts,
  privacyMode,
  onOpenRecapCard,
}) => {
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const now = useMemo(() => new Date(), []);
  const currentMonth = useMemo(() => getYearMonth(now), [now]);

  const summary = useMemo(
    () => computeMonthlySummary(transactions, currentMonth),
    [transactions, currentMonth]
  );

  const streakDays = useMemo(() => computeStreakDays(transactions, now), [transactions, now]);

  const health = useMemo(
    () =>
      computeFinancialHealthScore({
        monthlyIncome: summary.income,
        monthlyExpense: summary.expense,
        monthlyLimit,
        streakDays,
        bills,
        goals,
        debts,
        now,
      }),
    [summary, monthlyLimit, streakDays, bills, goals, debts, now]
  );

  const sevenDayFlow = useMemo(() => computeSevenDayFlow(transactions, now), [transactions, now]);

  const maxFlowVal = useMemo(() => {
    return Math.max(1, ...sevenDayFlow.map((d) => Math.max(d.income, d.expense)));
  }, [sevenDayFlow]);

  const avgDailyExpense = useMemo(() => {
    const dayOfMonth = Math.max(1, now.getDate());
    return Math.round(summary.expense / dayOfMonth);
  }, [summary.expense, now]);

  const categoryBreakdown = useMemo(() => {
    const entries = Object.entries(summary.categoryTotals).sort((a, b) => b[1] - a[1]);
    return entries.map(([catName, amount]) => {
      const def = getCategoryDef(catName);
      const pct = summary.expense > 0 ? Math.round((amount / summary.expense) * 100) : 0;
      return {
        name: catName,
        amount,
        pct,
        color: def.color,
      };
    });
  }, [summary]);

  // SVG Donut segments
  const donutSegments = useMemo(() => {
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    return categoryBreakdown.map((item) => {
      const fraction = summary.expense > 0 ? item.amount / summary.expense : 0;
      const dashLength = fraction * circumference;
      const segment = {
        ...item,
        dashArray: `${dashLength} ${circumference - dashLength}`,
        dashOffset: -offset,
      };
      offset += dashLength;
      return segment;
    });
  }, [categoryBreakdown, summary.expense]);

  // Health score radial arc
  const scoreRadius = 52;
  const scoreArc = Math.PI * scoreRadius;
  const scoreDashOffset = scoreArc * (1 - Math.min(100, health.score) / 100);

  return (
    <div className="space-y-5 animate-cd-rise">
      {/* 3-Card KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0f1613] p-4 space-y-1">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">Tabungan Bersih Bulan Ini</div>
          <div
            className={`text-lg font-display font-extrabold ${
              summary.net >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            <AnimatedRupiah value={summary.net} signed={summary.net !== 0} masked={privacyMode} />
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0f1613] p-4 space-y-1">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">Rata-Rata Keluar / Hari</div>
          <div className="text-lg font-display font-extrabold text-zinc-900 dark:text-zinc-100">
            <AnimatedRupiah value={avgDailyExpense} masked={privacyMode} />
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0f1613] p-4 space-y-1">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">Rasio Tabungan</div>
          <div className="text-lg font-display font-extrabold font-mono-nums text-sky-600 dark:text-sky-400">
            {health.savingsRate}%
          </div>
        </div>
      </div>

      {/* Financial Health Score Dial */}
      <section className="rounded-3xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0f1613] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <HeartPulse className="w-4 h-4" aria-hidden="true" />
            </div>
            <h2 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-50">
              Skor Kesehatan Keuangan
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenRecapCard}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/50 active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <ImageIcon className="w-3.5 h-3.5 text-emerald-500" />
            Kartu Rekap
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-6 pt-1">
          <div className="relative w-36 h-22 shrink-0 flex items-end justify-center">
            <svg viewBox="0 0 136 78" className="w-full h-full overflow-visible">
              <path
                d="M 16 68 A 52 52 0 0 1 120 68"
                fill="none"
                stroke="currentColor"
                className="text-zinc-100 dark:text-zinc-800"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <path
                d="M 16 68 A 52 52 0 0 1 120 68"
                fill="none"
                stroke={health.score >= 75 ? '#10b981' : health.score >= 55 ? '#f59e0b' : '#f43f5e'}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={scoreArc}
                strokeDashoffset={scoreDashOffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute bottom-0.5 text-center">
              <span className="text-2xl font-display font-extrabold font-mono-nums text-zinc-900 dark:text-zinc-50">
                {health.score}
              </span>
              <span className="text-xs font-mono-nums text-zinc-400">/100</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              {health.label}
            </div>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {health.advice}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400 pt-1 font-mono-nums">
              <span>Pemakaian limit: {health.budgetUsagePct}%</span>
              <span aria-hidden="true">·</span>
              <span>Streak: {streakDays} hari</span>
            </div>
          </div>
        </div>
      </section>

      {/* 7-Day Cashflow Bar Chart */}
      <section className="rounded-3xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0f1613] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <BarChart3 className="w-4 h-4" aria-hidden="true" />
            </div>
            <h2 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-50">
              Arus Kas 7 Hari Terakhir
            </h2>
          </div>

          <div className="flex items-center gap-4 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" aria-hidden="true" />
              Masuk
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-rose-500" aria-hidden="true" />
              Keluar
            </span>
          </div>
        </div>

        <div className="relative pt-2">
          <div className="flex items-end gap-3">
            {/* Y-axis scale */}
            <div className="hidden sm:flex flex-col justify-between h-32 pb-1 text-[10px] font-mono-nums text-zinc-400 dark:text-zinc-500 shrink-0 select-none">
              <span>{formatRupiah(maxFlowVal, { compact: true, masked: privacyMode })}</span>
              <span>{formatRupiah(Math.round(maxFlowVal / 2), { compact: true, masked: privacyMode })}</span>
              <span>Rp 0</span>
            </div>

            <div className="flex-1 grid grid-cols-7 gap-2 sm:gap-3 items-end h-40 relative">
              <div className="absolute inset-x-0 top-1 border-t border-dashed border-zinc-200/70 dark:border-zinc-800/80 pointer-events-none" />
              <div className="absolute inset-x-0 top-16 border-t border-dashed border-zinc-200/70 dark:border-zinc-800/80 pointer-events-none" />

              {sevenDayFlow.map((day) => {
                const incomeH = day.income > 0 ? Math.max(8, Math.round((day.income / maxFlowVal) * 124)) : 4;
                const expenseH = day.expense > 0 ? Math.max(8, Math.round((day.expense / maxFlowVal) * 124)) : 4;
                const isHovered = hoveredDay === day.dateKey;

                return (
                  <div
                    key={day.dateKey}
                    onMouseEnter={() => setHoveredDay(day.dateKey)}
                    onMouseLeave={() => setHoveredDay(null)}
                    className={`relative flex flex-col items-center gap-2 h-full justify-end rounded-xl px-1 transition-colors ${
                      isHovered ? 'bg-zinc-100/70 dark:bg-zinc-900/60' : ''
                    }`}
                  >
                    {isHovered && (day.income > 0 || day.expense > 0) && (
                      <div className="absolute -top-9 z-10 px-2.5 py-1 rounded-lg bg-zinc-900 dark:bg-zinc-800 text-white text-[10px] font-mono-nums whitespace-nowrap shadow-md pointer-events-none">
                        +{formatRupiah(day.income, { compact: true, masked: privacyMode })} / -
                        {formatRupiah(day.expense, { compact: true, masked: privacyMode })}
                      </div>
                    )}

                    <div className="flex items-end gap-1 h-32">
                      <div
                        className={`w-3 sm:w-4 rounded-t-md transition-all duration-300 ${
                          day.income > 0
                            ? 'bg-emerald-500'
                            : 'bg-zinc-200 dark:bg-zinc-800'
                        }`}
                        style={{ height: `${incomeH}px` }}
                        title={`Masuk: ${formatRupiah(day.income, { masked: privacyMode })}`}
                      />
                      <div
                        className={`w-3 sm:w-4 rounded-t-md transition-all duration-300 ${
                          day.expense > 0
                            ? 'bg-rose-500'
                            : 'bg-zinc-200 dark:bg-zinc-800'
                        }`}
                        style={{ height: `${expenseH}px` }}
                        title={`Keluar: ${formatRupiah(day.expense, { masked: privacyMode })}`}
                      />
                    </div>
                    <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      {day.dayLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Spending Breakdown Donut + Interactive Ranked List */}
      <section className="rounded-3xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0f1613] p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <PieChart className="w-4 h-4" aria-hidden="true" />
          </div>
          <h2 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-50">
            Proporsi Pengeluaran Bulan Ini
          </h2>
        </div>

        {categoryBreakdown.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400 py-6 text-center">
            Belum ada pengeluaran bulan ini untuk ditampilkan di grafik.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6 items-center">
            {/* Interactive Donut SVG */}
            <div className="flex items-center justify-center">
              <div className="relative w-44 h-44">
                <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                  <circle
                    cx="70"
                    cy="70"
                    r="52"
                    fill="none"
                    stroke="currentColor"
                    className="text-zinc-100 dark:text-zinc-800"
                    strokeWidth="18"
                  />
                  {donutSegments.map((seg) => {
                    const active = hoveredCategory === seg.name;
                    const dimmed = hoveredCategory !== null && !active;
                    return (
                      <circle
                        key={seg.name}
                        cx="70"
                        cy="70"
                        r="52"
                        fill="none"
                        stroke={seg.color}
                        strokeWidth={active ? '21' : '18'}
                        strokeDasharray={seg.dashArray}
                        strokeDashoffset={seg.dashOffset}
                        style={{
                          opacity: dimmed ? 0.35 : 1,
                          transition: 'all 180ms ease',
                        }}
                        onMouseEnter={() => setHoveredCategory(seg.name)}
                        onMouseLeave={() => setHoveredCategory(null)}
                      />
                    );
                  })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3 pointer-events-none">
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate max-w-24">
                    {hoveredCategory ?? 'Total Keluar'}
                  </span>
                  <span className="text-xs font-bold font-mono-nums text-zinc-900 dark:text-zinc-100">
                    {hoveredCategory
                      ? formatRupiah(
                          categoryBreakdown.find((c) => c.name === hoveredCategory)?.amount ?? 0,
                          { compact: true, masked: privacyMode }
                        )
                      : formatRupiah(summary.expense, { compact: true, masked: privacyMode })}
                  </span>
                </div>
              </div>
            </div>

            {/* Category Breakdown List */}
            <div className="space-y-2.5">
              {categoryBreakdown.map((item) => {
                const active = hoveredCategory === item.name;
                return (
                  <div
                    key={item.name}
                    onMouseEnter={() => setHoveredCategory(item.name)}
                    onMouseLeave={() => setHoveredCategory(null)}
                    className={`rounded-xl px-2.5 py-2 space-y-1.5 transition-colors ${
                      active ? 'bg-zinc-100/80 dark:bg-zinc-900/80' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs sm:text-sm">
                      <span className="inline-flex items-center gap-2 font-medium text-zinc-800 dark:text-zinc-200">
                        <CategoryIcon category={item.name} size="sm" />
                        <span>{item.name}</span>
                      </span>
                      <span className="font-mono-nums text-zinc-700 dark:text-zinc-300">
                        <strong>{formatRupiah(item.amount, { masked: privacyMode })}</strong>{' '}
                        <span className="text-zinc-400">({item.pct}%)</span>
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${item.pct}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
