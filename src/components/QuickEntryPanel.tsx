import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, Check, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { CATEGORIES } from '../data/defaults';
import type { Transaction, TransactionType, Wallet } from '../types/finance';
import { evaluateExpression, formatRupiah } from '../utils/finance';
import { CategoryIcon } from './CategoryIcon';

interface QuickEntryPanelProps {
  wallets: Wallet[];
  editingTx: Transaction | null;
  onCancelEdit: () => void;
  onSaveTransaction: (payload: {
    id?: string;
    type: TransactionType;
    amount: number;
    walletId: string;
    toWalletId?: string;
    category: string;
    note: string;
    timestamp: string;
  }) => void;
  focusSignal: number;
  initialTypeSignal?: { type: TransactionType; seq: number } | null;
  isDrawer?: boolean;
  onCloseDrawer?: () => void;
}

function getLocalNowParts(): { date: string; time: string } {
  const now = new Date();
  const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(
    2,
    '0'
  )}`;
  return { date, time };
}

export const QuickEntryPanel: React.FC<QuickEntryPanelProps> = ({
  wallets,
  editingTx,
  onCancelEdit,
  onSaveTransaction,
  focusSignal,
  initialTypeSignal,
  isDrawer = false,
  onCloseDrawer,
}) => {
  const initialNow = useMemo(() => getLocalNowParts(), []);
  const [type, setType] = useState<TransactionType>('expense');
  const [amountExpr, setAmountExpr] = useState('');
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? 'tunai');
  const [toWalletId, setToWalletId] = useState(wallets[1]?.id ?? wallets[0]?.id ?? 'rekening');
  const [category, setCategory] = useState('Makan & Minum');
  const [dateStr, setDateStr] = useState(initialNow.date);
  const [timeStr, setTimeStr] = useState(initialNow.time);
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const amountInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusSignal > 0) {
      amountInputRef.current?.focus();
    }
  }, [focusSignal]);

  useEffect(() => {
    if (initialTypeSignal) {
      setType(initialTypeSignal.type);
      if (initialTypeSignal.type === 'income') {
        setCategory('Gaji');
      } else if (initialTypeSignal.type === 'expense') {
        setCategory('Makan & Minum');
      } else {
        setCategory('Pindah Saldo');
      }
    }
  }, [initialTypeSignal]);

  useEffect(() => {
    if (editingTx) {
      setType(editingTx.type);
      setAmountExpr(String(editingTx.amount));
      setWalletId(editingTx.walletId);
      if (editingTx.toWalletId) setToWalletId(editingTx.toWalletId);
      setCategory(editingTx.category);
      const [d, t] = editingTx.timestamp.split('T');
      if (d) setDateStr(d);
      if (t) setTimeStr(t.slice(0, 5));
      setNote(editingTx.note || '');
      setErrorMsg('');
    }
  }, [editingTx]);

  useEffect(() => {
    if (!wallets.some((w) => w.id === walletId) && wallets[0]) {
      setWalletId(wallets[0].id);
    }
    if (!wallets.some((w) => w.id === toWalletId) && wallets[1]) {
      setToWalletId(wallets[1].id);
    }
  }, [wallets, walletId, toWalletId]);

  const evaluatedAmount = useMemo(() => evaluateExpression(amountExpr), [amountExpr]);

  const availableCategories = useMemo(() => {
    if (type === 'transfer') return [];
    return CATEGORIES.filter((c) => c.forType === type);
  }, [type]);

  const handleTypeSwitch = (nextType: TransactionType) => {
    setType(nextType);
    setErrorMsg('');
    if (nextType === 'expense') {
      setCategory('Makan & Minum');
    } else if (nextType === 'income') {
      setCategory('Gaji');
    } else {
      setCategory('Pindah Saldo');
      if (toWalletId === walletId && wallets.length > 1) {
        const alt = wallets.find((w) => w.id !== walletId);
        if (alt) setToWalletId(alt.id);
      }
    }
  };

  const addQuickAmount = (delta: number) => {
    setErrorMsg('');
    const current = evaluateExpression(amountExpr) ?? 0;
    const next = Math.max(0, current + delta);
    setAmountExpr(String(next));
  };

  const appendOperator = (op: string) => {
    setErrorMsg('');
    if (op === 'C') {
      setAmountExpr('');
      return;
    }
    if (op === '=') {
      if (evaluatedAmount !== null && evaluatedAmount > 0) {
        setAmountExpr(String(evaluatedAmount));
      }
      return;
    }
    setAmountExpr((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return '';
      return `${trimmed} ${op} `;
    });
    amountInputRef.current?.focus();
  };

  const resetForm = () => {
    const nowParts = getLocalNowParts();
    setAmountExpr('');
    setNote('');
    setDateStr(nowParts.date);
    setTimeStr(nowParts.time);
    setErrorMsg('');
    if (editingTx) onCancelEdit();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = evaluateExpression(amountExpr);
    if (amount === null || amount <= 0) {
      setErrorMsg('Masukkan nominal valid lebih dari Rp 0 (contoh: 25000 atau 15k + 10k).');
      amountInputRef.current?.focus();
      return;
    }
    if (type === 'transfer' && walletId === toWalletId) {
      setErrorMsg('Pilih dompet tujuan yang berbeda dari dompet asal.');
      return;
    }

    onSaveTransaction({
      id: editingTx?.id,
      type,
      amount,
      walletId,
      toWalletId: type === 'transfer' ? toWalletId : undefined,
      category: type === 'transfer' ? 'Pindah Saldo' : category,
      note: note.trim(),
      timestamp: `${dateStr}T${timeStr}`,
    });

    resetForm();
    if (isDrawer && onCloseDrawer) {
      onCloseDrawer();
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-3xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0f1613] p-5 space-y-4 ${
        isDrawer ? 'h-full overflow-y-auto rounded-none sm:rounded-l-3xl border-y-0 border-r-0' : ''
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-50">
            {editingTx ? 'Edit Transaksi' : 'Catat Cepat'}
          </h2>
          {editingTx && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Batal
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          {!isDrawer && (
            <span className="text-[11px] font-mono-nums text-zinc-400 dark:text-zinc-500 whitespace-nowrap">
              Tekan N
            </span>
          )}
          {isDrawer && onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              aria-label="Tutup Catat Cepat"
              className="p-1.5 rounded-xl text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 dark:text-zinc-400"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Mode Switch */}
      <div
        role="tablist"
        aria-label="Tipe transaksi"
        className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-zinc-100 dark:bg-zinc-900/90"
      >
        <button
          type="button"
          role="tab"
          aria-selected={type === 'expense'}
          onClick={() => handleTypeSwitch('expense')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
            type === 'expense'
              ? 'bg-white dark:bg-rose-500/20 text-rose-600 dark:text-rose-300 shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
        >
          <Minus className="w-3.5 h-3.5" />
          Keluar
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={type === 'income'}
          onClick={() => handleTypeSwitch('income')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
            type === 'income'
              ? 'bg-white dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
          Masuk
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={type === 'transfer'}
          onClick={() => handleTypeSwitch('transfer')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
            type === 'transfer'
              ? 'bg-white dark:bg-sky-500/20 text-sky-600 dark:text-sky-300 shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
        >
          <ArrowLeftRight className="w-3.5 h-3.5" />
          Pindah
        </button>
      </div>

      {/* Expression Display */}
      <div className="space-y-1.5">
        <label htmlFor="quick-amount-input" className="sr-only">
          Nominal transaksi
        </label>
        <div className="flex items-center gap-2.5 px-4 py-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 focus-within:border-emerald-500 dark:focus-within:border-emerald-500 transition-colors">
          <span className="text-sm font-semibold text-zinc-400 dark:text-zinc-500 select-none">
            Rp
          </span>
          <input
            ref={amountInputRef}
            id="quick-amount-input"
            type="text"
            inputMode="text"
            value={amountExpr}
            onChange={(e) => {
              setAmountExpr(e.target.value);
              setErrorMsg('');
            }}
            placeholder="0 atau 15k + 12k"
            className="w-full bg-transparent text-xl font-bold font-mono-nums text-zinc-900 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none"
          />
          {evaluatedAmount !== null && amountExpr.trim() && (
            <span className="text-xs font-mono-nums font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap shrink-0">
              = {formatRupiah(evaluatedAmount)}
            </span>
          )}
        </div>
        {errorMsg && (
          <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
            {errorMsg}
          </p>
        )}
      </div>

      {/* Quick Presets */}
      <div className="grid grid-cols-4 gap-1.5">
        {[
          { label: '+10rb', val: 10000 },
          { label: '+20rb', val: 20000 },
          { label: '+50rb', val: 50000 },
          { label: '+100rb', val: 100000 },
        ].map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => addQuickAmount(preset.val)}
            className="py-1.5 px-2 rounded-xl text-xs font-mono-nums font-semibold bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-emerald-500/12 hover:text-emerald-700 dark:hover:text-emerald-300 active:scale-[0.97] transition-all whitespace-nowrap"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Mini Calculator Strip */}
      <div className="grid grid-cols-5 gap-1.5">
        {['+', '−', '×', '=', 'C'].map((op) => (
          <button
            key={op}
            type="button"
            aria-label={
              op === '=' ? 'Hitung hasil' : op === 'C' ? 'Bersihkan nominal' : `Operator ${op}`
            }
            onClick={() => appendOperator(op)}
            className={`py-1.5 rounded-xl text-sm font-bold active:scale-[0.96] transition-all ${
              op === '='
                ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                : op === 'C'
                ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20'
                : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800'
            }`}
          >
            {op}
          </button>
        ))}
      </div>

      {/* Wallet Selector */}
      <div className="space-y-2">
        <span className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400">
          {type === 'transfer' ? 'Dari Dompet' : 'Dompet / Sumber Dana'}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {wallets.map((w) => {
            const active = walletId === w.id;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => setWalletId(w.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap active:scale-[0.98] ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/50'
                    : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800'
                }`}
              >
                <span aria-hidden="true">{w.icon}</span>
                <span>{w.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Destination Wallet */}
      {type === 'transfer' && (
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            Ke Dompet Tujuan
          </span>
          <div className="flex flex-wrap gap-1.5">
            {wallets.map((w) => {
              const active = toWalletId === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  disabled={w.id === walletId}
                  onClick={() => setToWalletId(w.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap disabled:opacity-40 ${
                    active
                      ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300 ring-1 ring-sky-500/50'
                      : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  <span aria-hidden="true">{w.icon}</span>
                  <span>{w.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Category Selector */}
      {type !== 'transfer' && (
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            Kategori
          </span>
          <div className="flex flex-wrap gap-1.5">
            {availableCategories.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap active:scale-[0.98] ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/50'
                      : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800'
                  }`}
                >
                  <CategoryIcon category={cat.id} size="sm" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Date & Time */}
      <div className="space-y-1.5">
        <span className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400">
          Tanggal &amp; Waktu
        </span>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="date"
            aria-label="Tanggal transaksi"
            value={dateStr}
            onChange={(e) => setDateStr(e.target.value)}
            className="w-full px-3 py-2 rounded-xl text-xs font-mono-nums bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
          />
          <input
            type="time"
            aria-label="Waktu transaksi"
            value={timeStr}
            onChange={(e) => setTimeStr(e.target.value)}
            className="w-full px-3 py-2 rounded-xl text-xs font-mono-nums bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Note */}
      <div className="space-y-1.5">
        <label
          htmlFor="quick-note-input"
          className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400"
        >
          Catatan (Opsional)
        </label>
        <input
          id="quick-note-input"
          type="text"
          maxLength={200}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Contoh: Kopi susu, bensin, transfer..."
          className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500"
        />
      </div>

      {/* Submit */}
      <button
        type="submit"
        className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-sm font-bold bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white transition-all whitespace-nowrap"
      >
        <Check className="w-4 h-4" />
        {editingTx ? 'Simpan Perubahan' : 'Simpan Transaksi'}
      </button>
    </form>
  );
};
