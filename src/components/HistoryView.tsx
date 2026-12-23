import React, { useMemo, useState } from 'react';
import { Copy, Download, Pencil, ReceiptText, Search, Trash2 } from 'lucide-react';
import type { Transaction, TransactionType, Wallet } from '../types/finance';
import { buildCsvExport, formatRupiah, getYearMonth } from '../utils/finance';
import { CategoryIcon } from './CategoryIcon';

interface HistoryViewProps {
  transactions: Transaction[];
  wallets: Wallet[];
  privacyMode: boolean;
  onEditTx: (tx: Transaction) => void;
  onDuplicateTx: (tx: Transaction) => void;
  onDeleteTx: (id: string) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  transactions,
  wallets,
  privacyMode,
  onEditTx,
  onDuplicateTx,
  onDeleteTx,
}) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [walletFilter, setWalletFilter] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');

  const walletMap = useMemo(() => new Map(wallets.map((w) => [w.id, w])), [wallets]);

  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    for (const tx of transactions) {
      const ym = getYearMonth(tx.timestamp);
      if (ym) months.add(ym);
    }
    return [...months].sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...transactions]
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (walletFilter !== 'all' && tx.walletId !== walletFilter && tx.toWalletId !== walletFilter) {
          return false;
        }
        if (monthFilter !== 'all' && getYearMonth(tx.timestamp) !== monthFilter) {
          return false;
        }
        if (q) {
          const wName = walletMap.get(tx.walletId)?.name.toLowerCase() ?? '';
          const match =
            tx.note.toLowerCase().includes(q) ||
            tx.category.toLowerCase().includes(q) ||
            wName.includes(q);
          if (!match) return false;
        }
        return true;
      });
  }, [transactions, typeFilter, walletFilter, monthFilter, search, walletMap]);

  const handleExportCsv = () => {
    const csv = buildCsvExport(filtered, wallets);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `catat-duit-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="rounded-3xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0f1613] p-6 space-y-5 animate-cd-rise">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <ReceiptText className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-50">
              Semua Riwayat Transaksi ({filtered.length})
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Cari, saring, edit, atau ekspor catatan keuangamu
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/50 active:scale-[0.98] transition-all whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 text-emerald-500" />
          Export CSV
        </button>
      </div>

      {/* Search + Filters */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Cari riwayat transaksi"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari catatan, kategori, atau dompet..."
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <select
            aria-label="Filter bulan"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-emerald-500"
          >
            <option value="all">Semua Bulan</option>
            {availableMonths.map((ym) => (
              <option key={ym} value={ym}>
                Periode {ym}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter dompet"
            value={walletFilter}
            onChange={(e) => setWalletFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-emerald-500"
          >
            <option value="all">Semua Dompet</option>
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.icon} {w.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all' as const, label: 'Semua' },
            { id: 'expense' as const, label: 'Pengeluaran' },
            { id: 'income' as const, label: 'Pemasukan' },
            { id: 'transfer' as const, label: 'Pindah Saldo' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                typeFilter === tab.id
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/50'
                  : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Transaction Rows */}
      {filtered.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400 py-8 text-center">
          Tidak ada transaksi yang cocok dengan filter.
        </p>
      ) : (
        <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
          {filtered.map((tx) => {
            const wallet = walletMap.get(tx.walletId);
            const toWallet = tx.toWalletId ? walletMap.get(tx.toWalletId) : null;
            const title = tx.note || tx.category;
            return (
              <div
                key={tx.id}
                className="py-3.5 px-2 -mx-2 rounded-2xl flex items-center justify-between gap-3 hover:bg-zinc-50/90 dark:hover:bg-zinc-900/50 transition-colors"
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
                      <span className="font-mono-nums">{tx.timestamp.replace('T', ' ')}</span>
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
            );
          })}
        </div>
      )}
    </section>
  );
};
