import React, { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Cloud,
  Copy,
  Download,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  LogOut,
  Moon,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../data/defaults';
import type {
  AppSettings,
  DebtRecord,
  QuickShortcut,
  RecurringBill,
  SavingsGoal,
  ThemeMode,
  Transaction,
  Wallet,
} from '../types/finance';
import {
  computeFinancialHealthScore,
  computeMonthlySummary,
  computeSplitBill,
  computeStreakDays,
  formatRupiah,
  getYearMonth,
} from '../utils/finance';
import { CatatDuitLogo } from './Logo';

const ModalFrame: React.FC<{
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}> = ({ title, onClose, children, maxWidth = 'max-w-lg' }) => {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-cd-fade"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0f1613] shadow-2xl animate-cd-rise`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 bg-white/95 dark:bg-[#0f1613]/95 backdrop-blur-xs">
          <h3 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-50">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Tutup ${title}`}
            className="p-1.5 rounded-xl text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 dark:text-zinc-400 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};

/* 1. Split Bill Otomatis Modal */
export const SplitBillModal: React.FC<{
  wallets: Wallet[];
  onClose: () => void;
  onSaveSplitBill: (payload: {
    title: string;
    totalAmount: number;
    perPerson: number;
    friends: string[];
    walletId: string;
  }) => void;
  onNotify: (msg: string) => void;
}> = ({ wallets, onClose, onSaveSplitBill, onNotify }) => {
  const [title, setTitle] = useState('');
  const [totalBill, setTotalBill] = useState('');
  const [tax, setTax] = useState('0');
  const [friendsRaw, setFriendsRaw] = useState('');
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? 'tunai');
  const [err, setErr] = useState('');

  const split = useMemo(
    () => computeSplitBill(Number(totalBill) || 0, Number(tax) || 0, friendsRaw, true),
    [totalBill, tax, friendsRaw]
  );

  const friendsList = useMemo(
    () =>
      friendsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    [friendsRaw]
  );

  const handleCopyWa = async () => {
    if (split.grandTotal <= 0 || friendsList.length === 0) {
      setErr('Isi total tagihan dan minimal 1 nama teman terlebih dahulu.');
      return;
    }
    const header = title.trim() ? `*${title.trim()}*\n` : '';
    try {
      await navigator.clipboard.writeText(`${header}${split.whatsappText}`);
      onNotify('Rincian Split Bill disalin untuk WhatsApp');
    } catch {
      onNotify('Siap dibagikan');
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (split.grandTotal <= 0 || friendsList.length === 0) {
      setErr('Masukkan total tagihan dan minimal 1 nama teman.');
      return;
    }
    onSaveSplitBill({
      title: title.trim() || 'Patungan Bersama',
      totalAmount: split.grandTotal,
      perPerson: split.perPerson,
      friends: friendsList,
      walletId,
    });
    onClose();
  };

  return (
    <ModalFrame title="Split Bill Otomatis" onClose={onClose}>
      <form onSubmit={handleSave} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="sb-title" className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            Judul Patungan / Tempat
          </label>
          <input
            id="sb-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Makan Malam Ramen"
            className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="sb-total" className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              Total Tagihan (Rp)
            </label>
            <input
              id="sb-total"
              type="number"
              min={0}
              value={totalBill}
              onChange={(e) => {
                setTotalBill(e.target.value);
                setErr('');
              }}
              placeholder="150000"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono-nums bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="sb-tax" className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              Pajak / Ongkir (Rp)
            </label>
            <input
              id="sb-tax"
              type="number"
              min={0}
              value={tax}
              onChange={(e) => setTax(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono-nums bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="sb-friends" className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            Nama Teman Ikut Patungan (Pisahkan Koma)
          </label>
          <input
            id="sb-friends"
            type="text"
            value={friendsRaw}
            onChange={(e) => {
              setFriendsRaw(e.target.value);
              setErr('');
            }}
            placeholder="Contoh: Raka, Dimas, Sari"
            className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="sb-wallet" className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            Dompet Pembayaranmu
          </label>
          <select
            id="sb-wallet"
            value={walletId}
            onChange={(e) => setWalletId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
          >
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.icon} {w.name}
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-3.5 space-y-1.5">
          {split.grandTotal > 0 && friendsList.length > 0 ? (
            <>
              <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                <span>Total ({split.participants.length} orang)</span>
                <span className="font-mono-nums font-semibold text-zinc-900 dark:text-zinc-100">
                  {formatRupiah(split.grandTotal)}
                </span>
              </div>
              <div className="text-sm font-bold font-mono-nums text-emerald-600 dark:text-emerald-400">
                {formatRupiah(split.perPerson)} / orang
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Menyimpan akan mencatat pengeluaran totalmu dan menambahkan {friendsList.length}{' '}
                piutang otomatis untuk {friendsList.join(', ')}.
              </p>
            </>
          ) : (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Masukkan total tagihan &amp; nama teman untuk melihat rincian otomatis.
            </p>
          )}
        </div>

        {err && (
          <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
            {err}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleCopyWa}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/50 transition-colors"
          >
            <Copy className="w-3.5 h-3.5" />
            Salin WA
          </button>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 transition-colors"
          >
            <Check className="w-3.5 h-3.5" />
            Simpan &amp; Masuk Piutang
          </button>
        </div>
      </form>
    </ModalFrame>
  );
};

/* 2. Settings Modal */
export const SettingsModal: React.FC<{
  settings: AppSettings;
  wallets: Wallet[];
  user: User | null;
  cloudSyncing: boolean;
  onClose: () => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onSetPin: (pin: string) => void;
  onClearPin: () => void;
  onAddWallet: (w: Omit<Wallet, 'id'>) => void;
  onDeleteWallet: (id: string) => void;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  onSyncNow: () => void;
  onPullCloud: () => void;
  onLoadDemo: () => void;
  onExportJson: () => void;
  onResetAll: () => void;
  onOpenDownloadPortal?: () => void;
}> = ({
  settings,
  wallets,
  user,
  cloudSyncing,
  onClose,
  onUpdateSettings,
  onSetPin,
  onClearPin,
  onAddWallet,
  onDeleteWallet,
  onSignInGoogle,
  onSignOutGoogle,
  onSyncNow,
  onPullCloud,
  onLoadDemo,
  onExportJson,
  onResetAll,
  onOpenDownloadPortal,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [showPinForm, setShowPinForm] = useState(false);
  const [limitInput, setLimitInput] = useState(String(settings.monthlyLimit));
  const [walletIcon, setWalletIcon] = useState('💳');
  const [walletName, setWalletName] = useState('');
  const [walletColor, setWalletColor] = useState('#10b981');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pinInput.replace(/\D/g, '');
    if (clean.length < 4) return;
    onSetPin(clean);
    setPinInput('');
    setShowPinForm(false);
  };

  const handleAddWalletSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletName.trim()) return;
    onAddWallet({
      name: walletName.trim().slice(0, 40),
      icon: walletIcon.trim() || '💳',
      color: walletColor,
      initialBalance: 0,
    });
    setWalletName('');
  };

  return (
    <ModalFrame title="Pengaturan" onClose={onClose}>
      <div className="space-y-6">
        {/* Cloud Sync with Firebase */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-900 dark:text-zinc-100">
            <Cloud className="w-4 h-4 text-emerald-500" />
            Cloud Sync Firebase
          </div>
          {user ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                    {user.displayName || 'Akun Google'}
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                    {user.email}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onSignOutGoogle}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-zinc-600 dark:text-zinc-300 bg-zinc-200/70 dark:bg-zinc-800 hover:bg-rose-500/15 hover:text-rose-600 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Keluar
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={cloudSyncing}
                  onClick={onSyncNow}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${cloudSyncing ? 'animate-spin' : ''}`} />
                  Simpan ke Cloud
                </button>
                <button
                  type="button"
                  disabled={cloudSyncing}
                  onClick={onPullCloud}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold bg-zinc-100 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/50 disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  Ambil dari Cloud
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-3.5 space-y-2.5">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Masuk dengan Google untuk menyimpan dan menyinkronkan catatan keuangamu antar
                perangkat secara aman.
              </p>
              <button
                type="button"
                onClick={onSignInGoogle}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                Hubungkan Google Cloud Sync
              </button>
            </div>
          )}
        </div>

        {/* Appearance & Security */}
        <div className="space-y-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-900 dark:text-zinc-100">
            <ShieldCheck className="w-4 h-4 text-sky-500" />
            Tampilan &amp; Keamanan
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-zinc-600 dark:text-zinc-400">Tema Antarmuka</span>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              {(['dark', 'light'] as ThemeMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: mode })}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    settings.theme === mode
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {mode === 'dark' ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
                  {mode === 'dark' ? 'Gelap' : 'Terang'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-zinc-600 dark:text-zinc-400">
              Mode Privasi (blur saldo · Shortcut H)
            </span>
            <button
              type="button"
              onClick={() => onUpdateSettings({ privacyMode: !settings.privacyMode })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                settings.privacyMode
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
                  : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800'
              }`}
            >
              {settings.privacyMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {settings.privacyMode ? 'Aktif' : 'Nonaktif'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-zinc-600 dark:text-zinc-400">
              PIN Aplikasi:{' '}
              <strong className="text-zinc-900 dark:text-zinc-100">
                {settings.pinHash ? 'Aktif' : 'Belum diatur'}
              </strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPinForm((v) => !v)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-zinc-100 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800"
              >
                {settings.pinHash ? 'Ganti PIN' : 'Atur PIN'}
              </button>
              <button
                type="button"
                disabled={!settings.pinHash}
                onClick={onClearPin}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-500/10 disabled:opacity-40"
              >
                Hapus PIN
              </button>
            </div>
          </div>

          {showPinForm && (
            <form onSubmit={handleSavePin} className="flex items-center gap-2 pt-1">
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                placeholder="Masukkan 4–6 digit PIN"
                className="flex-1 px-3 py-2 rounded-lg text-xs font-mono-nums bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500"
              >
                Simpan PIN
              </button>
            </form>
          )}
        </div>

        {/* Monthly Limit */}
        <div className="space-y-2 pt-4 border-t border-zinc-100 dark:border-zinc-800">
          <label
            htmlFor="settings-limit"
            className="block text-xs font-bold text-zinc-900 dark:text-zinc-100"
          >
            Limit Pengeluaran Bulanan (Rp)
          </label>
          <div className="flex items-center gap-2">
            <input
              id="settings-limit"
              type="number"
              min={10000}
              step={50000}
              value={limitInput}
              onChange={(e) => setLimitInput(e.target.value)}
              className="flex-1 px-3 py-2 rounded-lg text-sm font-mono-nums bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="button"
              onClick={() => {
                const v = Number(limitInput);
                if (Number.isFinite(v) && v > 0) onUpdateSettings({ monthlyLimit: v });
              }}
              className="px-4 py-2 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500"
            >
              Simpan Limit
            </button>
          </div>
        </div>

        {/* Custom Wallets */}
        <div className="space-y-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
          <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">Dompet Kustom</div>
          <div className="space-y-2">
            {wallets.map((w) => (
              <div
                key={w.id}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: w.color }}
                  />
                  <span>{w.icon}</span>
                  <span>{w.name}</span>
                </div>
                <button
                  type="button"
                  disabled={wallets.length <= 1}
                  onClick={() => onDeleteWallet(w.id)}
                  className="text-xs font-semibold text-rose-600 dark:text-rose-400 disabled:opacity-35"
                >
                  Hapus
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddWalletSubmit} className="grid grid-cols-[56px_1fr_44px_auto] gap-2">
            <input
              type="text"
              aria-label="Ikon dompet"
              maxLength={4}
              value={walletIcon}
              onChange={(e) => setWalletIcon(e.target.value)}
              className="px-2 py-2 text-center rounded-lg text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
            />
            <input
              type="text"
              aria-label="Nama dompet baru"
              maxLength={40}
              value={walletName}
              onChange={(e) => setWalletName(e.target.value)}
              placeholder="Nama dompet"
              className="px-3 py-2 rounded-lg text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
            />
            <input
              type="color"
              aria-label="Warna dompet"
              value={walletColor}
              onChange={(e) => setWalletColor(e.target.value)}
              className="w-11 h-9 p-0.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 cursor-pointer"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 whitespace-nowrap"
            >
              + Tambah
            </button>
          </form>
        </div>

        {/* Data Management */}
        <div className="space-y-2.5 pt-4 border-t border-zinc-100 dark:border-zinc-800">
          <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">Data &amp; Backup</div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-zinc-100 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800"
            >
              <Download className="w-3.5 h-3.5" />
              Backup JSON
            </button>
            <button
              type="button"
              onClick={() => {
                onLoadDemo();
                onClose();
              }}
              className="px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
            >
              Muat Data Contoh
            </button>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-500/10"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Reset Semua
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                  onClose();
                }}
                className="px-3 py-2 rounded-lg text-xs font-bold bg-rose-600 text-white"
              >
                Konfirmasi Reset Data
              </button>
            )}
          </div>
        </div>
        {/* Native Desktop & Mobile Download Portal */}
        {onOpenDownloadPortal && (
          <div className="space-y-2.5 pt-4 border-t border-zinc-100 dark:border-zinc-800">
            <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
              Aplikasi Desktop &amp; Android
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDownloadPortal();
              }}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Buka Halaman Unduh (Windows · macOS · Android)
            </button>
          </div>
        )}
      </div>
    </ModalFrame>
  );
};

/* 3. Shareable Recap Card Modal */
export const RecapCardModal: React.FC<{
  transactions: Transaction[];
  monthlyLimit: number;
  bills: RecurringBill[];
  goals: SavingsGoal[];
  debts: DebtRecord[];
  privacyMode: boolean;
  onClose: () => void;
}> = ({ transactions, monthlyLimit, bills, goals, debts, privacyMode, onClose }) => {
  const now = useMemo(() => new Date(), []);
  const currentMonth = useMemo(() => getYearMonth(now), [now]);
  const summary = useMemo(
    () => computeMonthlySummary(transactions, currentMonth),
    [transactions, currentMonth]
  );
  const streak = useMemo(() => computeStreakDays(transactions, now), [transactions, now]);
  const health = useMemo(
    () =>
      computeFinancialHealthScore({
        monthlyIncome: summary.income,
        monthlyExpense: summary.expense,
        monthlyLimit,
        streakDays: streak,
        bills,
        goals,
        debts,
        now,
      }),
    [summary, monthlyLimit, streak, bills, goals, debts, now]
  );

  const handleDownloadPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 960, 540);
    grad.addColorStop(0, '#042f24');
    grad.addColorStop(1, '#090d0c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 540);

    ctx.strokeStyle = 'rgba(52, 211, 153, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, 912, 492);

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('Catat Duit — Rekap Arus Kas', 56, 84);

    ctx.fillStyle = '#a1a1aa';
    ctx.font = '18px monospace';
    ctx.fillText(`Periode ${currentMonth} · Streak ${streak} Hari`, 56, 118);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px monospace';
    ctx.fillText(`Skor: ${health.score}/100`, 56, 200);

    ctx.fillStyle = '#6ee7b7';
    ctx.font = '22px sans-serif';
    ctx.fillText(health.label, 56, 238);

    ctx.fillStyle = '#d4d4d8';
    ctx.font = '20px sans-serif';
    ctx.fillText('Pemasukan Bulan Ini', 56, 330);
    ctx.fillText('Pengeluaran Bulan Ini', 480, 330);

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 34px monospace';
    ctx.fillText(formatRupiah(summary.income, { masked: privacyMode }), 56, 378);

    ctx.fillStyle = '#fb7185';
    ctx.fillText(formatRupiah(summary.expense, { masked: privacyMode }), 480, 378);

    ctx.fillStyle = '#71717a';
    ctx.font = '16px sans-serif';
    ctx.fillText('Dibuat dengan Catat Duit · Smart Cashflow', 56, 476);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-catat-duit-${currentMonth}.png`;
    a.click();
  };

  return (
    <ModalFrame title="Kartu Rekap Bulanan" onClose={onClose}>
      <div className="space-y-4">
        <div className="rounded-2xl bg-gradient-to-br from-[#063e2f] to-[#090d0c] border border-emerald-500/30 p-6 text-white space-y-5">
          <div className="flex items-center justify-between">
            <CatatDuitLogo size={34} subtitle={`Rekap ${currentMonth}`} />
            <span className="text-xs font-mono-nums text-emerald-300">
              Streak {streak} Hari
            </span>
          </div>

          <div>
            <div className="text-xs text-zinc-400">Skor Kesehatan Keuangan</div>
            <div className="text-3xl font-display font-extrabold font-mono-nums text-emerald-300">
              {health.score}
              <span className="text-base text-zinc-400">/100</span>
            </div>
            <div className="text-sm font-semibold text-white mt-0.5">{health.label}</div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-3 border-t border-white/10">
            <div>
              <div className="text-xs text-zinc-400">Pemasukan</div>
              <div className="text-base font-bold font-mono-nums text-emerald-300">
                {formatRupiah(summary.income, { masked: privacyMode })}
              </div>
            </div>
            <div>
              <div className="text-xs text-zinc-400">Pengeluaran</div>
              <div className="text-base font-bold font-mono-nums text-rose-300">
                {formatRupiah(summary.expense, { masked: privacyMode })}
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadPng}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 transition-colors"
        >
          <Download className="w-4 h-4" />
          Unduh Kartu Rekap (PNG)
        </button>
      </div>
    </ModalFrame>
  );
};

/* 4. Add Shortcut Modal */
export const ShortcutModal: React.FC<{
  wallets: Wallet[];
  onClose: () => void;
  onAddShortcut: (sc: Omit<QuickShortcut, 'id'>) => void;
}> = ({ wallets, onClose, onAddShortcut }) => {
  const [label, setLabel] = useState('');
  const [icon, setIcon] = useState('☕');
  const [amount, setAmount] = useState('');
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? 'tunai');
  const [category, setCategory] = useState('Makan & Minum');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!label.trim() || !Number.isFinite(amt) || amt <= 0) return;
    onAddShortcut({
      label: label.trim().slice(0, 40),
      icon: icon.trim() || '⚡',
      type: 'expense',
      amount: amt,
      walletId,
      category,
    });
    onClose();
  };

  return (
    <ModalFrame title="Tambah Shortcut 1-Tap" onClose={onClose} maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-[64px_1fr] gap-2.5">
          <div>
            <label htmlFor="sc-icon" className="block text-xs font-semibold text-zinc-500 mb-1">
              Ikon
            </label>
            <input
              id="sc-icon"
              type="text"
              maxLength={4}
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              className="w-full px-2 py-2.5 text-center rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
            />
          </div>
          <div>
            <label htmlFor="sc-label" className="block text-xs font-semibold text-zinc-500 mb-1">
              Nama Shortcut
            </label>
            <input
              id="sc-label"
              type="text"
              required
              maxLength={40}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Contoh: Es Teh"
              className="w-full px-3 py-2.5 rounded-xl text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
            />
          </div>
        </div>

        <div>
          <label htmlFor="sc-amount" className="block text-xs font-semibold text-zinc-500 mb-1">
            Nominal (Rp)
          </label>
          <input
            id="sc-amount"
            type="number"
            required
            min={100}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="15000"
            className="w-full px-3 py-2.5 rounded-xl text-sm font-mono-nums bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="sc-wallet" className="block text-xs font-semibold text-zinc-500 mb-1">
              Dompet
            </label>
            <select
              id="sc-wallet"
              value={walletId}
              onChange={(e) => setWalletId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.icon} {w.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="sc-cat" className="block text-xs font-semibold text-zinc-500 mb-1">
              Kategori
            </label>
            <select
              id="sc-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
            >
              {CATEGORIES.filter((c) => c.forType === 'expense').map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500"
        >
          Simpan Shortcut
        </button>
      </form>
    </ModalFrame>
  );
};

/* 5. Plan Modals (Goal, Deposit, Bill, Debt) */
export const AddGoalModal: React.FC<{
  onClose: () => void;
  onAddGoal: (g: Omit<SavingsGoal, 'id'>) => void;
}> = ({ onClose, onAddGoal }) => {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('🐷');
  const [targetAmount, setTargetAmount] = useState('');
  const [deadline, setDeadline] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(targetAmount);
    if (!name.trim() || !Number.isFinite(target) || target <= 0) return;
    onAddGoal({
      name: name.trim().slice(0, 60),
      icon: icon.trim() || '🐷',
      targetAmount: target,
      currentAmount: 0,
      deadline: deadline || undefined,
    });
    onClose();
  };

  return (
    <ModalFrame title="Tambah Target Celengan" onClose={onClose} maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-[64px_1fr] gap-2.5">
          <div>
            <label htmlFor="goal-icon" className="block text-xs font-semibold text-zinc-500 mb-1">
              Ikon
            </label>
            <input
              id="goal-icon"
              type="text"
              maxLength={4}
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              className="w-full px-2 py-2.5 text-center rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
            />
          </div>
          <div>
            <label htmlFor="goal-name" className="block text-xs font-semibold text-zinc-500 mb-1">
              Nama Impian
            </label>
            <input
              id="goal-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Dana Darurat / Laptop Baru"
              className="w-full px-3 py-2.5 rounded-xl text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="goal-target" className="block text-xs font-semibold text-zinc-500 mb-1">
              Target Nominal (Rp)
            </label>
            <input
              id="goal-target"
              type="number"
              required
              min={1000}
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              placeholder="5000000"
              className="w-full px-3 py-2.5 rounded-xl text-sm font-mono-nums bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
            />
          </div>
          <div>
            <label htmlFor="goal-deadline" className="block text-xs font-semibold text-zinc-500 mb-1">
              Tenggat (Opsional)
            </label>
            <input
              id="goal-deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl text-xs font-mono-nums bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
            />
          </div>
        </div>
        <button
          type="submit"
          className="w-full py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500"
        >
          Buat Target Celengan
        </button>
      </form>
    </ModalFrame>
  );
};

export const DepositGoalModal: React.FC<{
  goal: SavingsGoal;
  wallets: Wallet[];
  onClose: () => void;
  onConfirmDeposit: (goalId: string, amount: number, walletId: string) => void;
}> = ({ goal, wallets, onClose, onConfirmDeposit }) => {
  const [amount, setAmount] = useState('100000');
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? 'rekening');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    onConfirmDeposit(goal.id, amt, walletId);
    onClose();
  };

  return (
    <ModalFrame title={`Nabung: ${goal.name}`} onClose={onClose} maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="dep-amt" className="block text-xs font-semibold text-zinc-500 mb-1">
            Nominal Setoran (Rp)
          </label>
          <input
            id="dep-amt"
            type="number"
            required
            min={1000}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl text-sm font-mono-nums bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
          />
        </div>
        <div>
          <label htmlFor="dep-wallet" className="block text-xs font-semibold text-zinc-500 mb-1">
            Ambil dari Dompet
          </label>
          <select
            id="dep-wallet"
            value={walletId}
            onChange={(e) => setWalletId(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
          >
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.icon} {w.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="w-full py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500"
        >
          Setor ke Celengan
        </button>
      </form>
    </ModalFrame>
  );
};

export const AddBillModal: React.FC<{
  wallets: Wallet[];
  onClose: () => void;
  onAddBill: (b: Omit<RecurringBill, 'id'>) => void;
}> = ({ wallets, onClose, onAddBill }) => {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDay, setDueDay] = useState('25');
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? 'rekening');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    const day = Math.max(1, Math.min(31, Number(dueDay) || 1));
    if (!name.trim() || !Number.isFinite(amt) || amt <= 0) return;
    onAddBill({
      name: name.trim().slice(0, 60),
      amount: amt,
      dueDay: day,
      walletId,
      category: 'Tagihan & Kuota',
    });
    onClose();
  };

  return (
    <ModalFrame title="Tambah Tagihan Rutin" onClose={onClose} maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="bill-name" className="block text-xs font-semibold text-zinc-500 mb-1">
            Nama Tagihan
          </label>
          <input
            id="bill-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: WiFi Rumah / Kos"
            className="w-full px-3 py-2.5 rounded-xl text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="bill-amt" className="block text-xs font-semibold text-zinc-500 mb-1">
              Nominal (Rp)
            </label>
            <input
              id="bill-amt"
              type="number"
              required
              min={1000}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="350000"
              className="w-full px-3 py-2.5 rounded-xl text-sm font-mono-nums bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
            />
          </div>
          <div>
            <label htmlFor="bill-day" className="block text-xs font-semibold text-zinc-500 mb-1">
              Tanggal Jatuh Tempo
            </label>
            <input
              id="bill-day"
              type="number"
              min={1}
              max={31}
              value={dueDay}
              onChange={(e) => setDueDay(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl text-sm font-mono-nums bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
            />
          </div>
        </div>
        <div>
          <label htmlFor="bill-wallet" className="block text-xs font-semibold text-zinc-500 mb-1">
            Dompet Pembayaran
          </label>
          <select
            id="bill-wallet"
            value={walletId}
            onChange={(e) => setWalletId(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
          >
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.icon} {w.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="w-full py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500"
        >
          Simpan Tagihan Rutin
        </button>
      </form>
    </ModalFrame>
  );
};

export const AddDebtModal: React.FC<{
  wallets: Wallet[];
  onClose: () => void;
  onAddDebt: (d: Omit<DebtRecord, 'id'>) => void;
}> = ({ wallets, onClose, onAddDebt }) => {
  const [kind, setKind] = useState<'receivable' | 'payable'>('receivable');
  const [person, setPerson] = useState('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? 'tunai');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!person.trim() || !title.trim() || !Number.isFinite(amt) || amt <= 0) return;
    onAddDebt({
      kind,
      person: person.trim().slice(0, 60),
      title: title.trim().slice(0, 80),
      amount: amt,
      dueDate: dueDate || undefined,
      settled: false,
      walletId,
    });
    onClose();
  };

  return (
    <ModalFrame title="Catat Utang / Piutang" onClose={onClose} maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setKind('receivable')}
            className={`py-2 rounded-lg text-xs font-semibold ${
              kind === 'receivable'
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'text-zinc-500'
            }`}
          >
            Piutang (Teman Utang)
          </button>
          <button
            type="button"
            onClick={() => setKind('payable')}
            className={`py-2 rounded-lg text-xs font-semibold ${
              kind === 'payable'
                ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                : 'text-zinc-500'
            }`}
          >
            Utang (Saya Utang)
          </button>
        </div>

        <div>
          <label htmlFor="debt-person" className="block text-xs font-semibold text-zinc-500 mb-1">
            Nama Orang
          </label>
          <input
            id="debt-person"
            type="text"
            required
            value={person}
            onChange={(e) => setPerson(e.target.value)}
            placeholder="Contoh: Raka"
            className="w-full px-3 py-2.5 rounded-xl text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
          />
        </div>
        <div>
          <label htmlFor="debt-title" className="block text-xs font-semibold text-zinc-500 mb-1">
            Keterangan
          </label>
          <input
            id="debt-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Talangan tiket konser"
            className="w-full px-3 py-2.5 rounded-xl text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="debt-amt" className="block text-xs font-semibold text-zinc-500 mb-1">
              Nominal (Rp)
            </label>
            <input
              id="debt-amt"
              type="number"
              required
              min={500}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="100000"
              className="w-full px-3 py-2.5 rounded-xl text-sm font-mono-nums bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
            />
          </div>
          <div>
            <label htmlFor="debt-due" className="block text-xs font-semibold text-zinc-500 mb-1">
              Jatuh Tempo
            </label>
            <input
              id="debt-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl text-xs font-mono-nums bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
            />
          </div>
        </div>
        <div>
          <label htmlFor="debt-wallet" className="block text-xs font-semibold text-zinc-500 mb-1">
            Dompet Terkait
          </label>
          <select
            id="debt-wallet"
            value={walletId}
            onChange={(e) => setWalletId(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
          >
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.icon} {w.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="w-full py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500"
        >
          Simpan Catatan
        </button>
      </form>
    </ModalFrame>
  );
};

/* 6. PIN Lock Overlay */
export const PinLockOverlay: React.FC<{
  expectedHash: string;
  onUnlock: () => void;
}> = ({ expectedHash, onUnlock }) => {
  const [pin, setPin] = useState('');
  const [err, setErr] = useState(false);

  const hashPin = (val: string) => btoa(`cd_pin_${val}`);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (hashPin(pin) === expectedHash) {
      onUnlock();
    } else {
      setErr(true);
      setPin('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-zinc-950/95 backdrop-blur-md animate-cd-fade">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xs rounded-3xl border border-zinc-800 bg-[#0f1613] p-6 text-center space-y-5 animate-cd-rise shadow-2xl"
      >
        <div className="flex justify-center">
          <CatatDuitLogo size={48} showWordmark={false} />
        </div>
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold text-zinc-50 inline-flex items-center gap-1.5">
            <Lock className="w-4 h-4 text-emerald-400" />
            Catat Duit Terkunci
          </h2>
          <p className="text-xs text-zinc-400">Masukkan PIN untuk membuka catatan keuanganmu.</p>
        </div>
        <input
          type="password"
          inputMode="numeric"
          autoFocus
          maxLength={6}
          aria-label="Masukkan PIN Aplikasi"
          value={pin}
          onChange={(e) => {
            setPin(e.target.value.replace(/\D/g, ''));
            setErr(false);
          }}
          placeholder="••••"
          className="w-full text-center tracking-[0.5em] text-2xl font-mono-nums py-3 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-50 focus:outline-none focus:border-emerald-500"
        />
        {err && <p className="text-xs text-rose-400">PIN salah. Silakan coba lagi.</p>}
        <button
          type="submit"
          className="w-full py-2.5 rounded-xl text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-500"
        >
          Buka Aplikasi
        </button>
      </form>
    </div>
  );
};
