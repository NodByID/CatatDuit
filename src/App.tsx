import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  BarChart3,
  Cloud,
  Compass,
  Download,
  Eye,
  EyeOff,
  History,
  LayoutDashboard,
  Moon,
  Plus,
  Receipt,
  Settings,
  Sun,
} from 'lucide-react';
import { DownloadPortal } from './components/DownloadPortal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HistoryView } from './components/HistoryView';
import { CatatDuitLogo } from './components/Logo';
import {
  AddBillModal,
  AddDebtModal,
  AddGoalModal,
  DepositGoalModal,
  PinLockOverlay,
  RecapCardModal,
  SettingsModal,
  ShortcutModal,
  SplitBillModal,
} from './components/Modals';
import { OverviewView } from './components/OverviewView';
import { PlansView } from './components/PlansView';
import { QuickEntryPanel } from './components/QuickEntryPanel';
import { StatsView } from './components/StatsView';
import { createDemoState, createInitialState } from './data/defaults';
import { isNativeAppRuntime } from './data/releases';
import {
  auth,
  fetchUserCloudState,
  googleProvider,
  pushUserCloudState,
} from './firebase';
import type {
  AppSettings,
  CatatDuitState,
  DebtRecord,
  QuickShortcut,
  RecurringBill,
  SavingsGoal,
  TabId,
  Transaction,
  TransactionType,
  Wallet,
} from './types/finance';
import { computeWalletBalances, formatRupiah, getYearMonth } from './utils/finance';

const STORAGE_KEY = 'catat_duit_state_v2';

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function loadLocalState(): CatatDuitState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<CatatDuitState>;
    const base = createInitialState();
    return {
      wallets:
        Array.isArray(parsed.wallets) && parsed.wallets.length > 0 ? parsed.wallets : base.wallets,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      shortcuts:
        Array.isArray(parsed.shortcuts) && parsed.shortcuts.length > 0
          ? parsed.shortcuts
          : base.shortcuts,
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      bills: Array.isArray(parsed.bills) ? parsed.bills : [],
      debts: Array.isArray(parsed.debts) ? parsed.debts : [],
      settings: {
        ...base.settings,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return createInitialState();
  }
}

function CatatDuitApp() {
  const [state, setState] = useState<CatatDuitState>(() => loadLocalState());
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [focusSignal, setFocusSignal] = useState(0);
  const [typeSignal, setTypeSignal] = useState<{ type: TransactionType; seq: number } | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showDownloadPortal, setShowDownloadPortal] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.location.hash === '#download' ||
      new URLSearchParams(window.location.search).get('page') === 'download'
    );
  });

  // Modals
  const [splitBillOpen, setSplitBillOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [recapOpen, setRecapOpen] = useState(false);
  const [shortcutModalOpen, setShortcutModalOpen] = useState(false);
  const [addGoalOpen, setAddGoalOpen] = useState(false);
  const [depositGoal, setDepositGoal] = useState<SavingsGoal | null>(null);
  const [addBillOpen, setAddBillOpen] = useState(false);
  const [addDebtOpen, setAddDebtOpen] = useState(false);

  // PIN Lock state
  const [unlocked, setUnlocked] = useState(() => !loadLocalState().settings.pinHash);

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Firebase Auth & Cloud Sync
  const [user, setUser] = useState<User | null>(null);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const syncDebounceRef = useRef<number | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const walletBalances = useMemo(
    () => computeWalletBalances(state.wallets, state.transactions),
    [state.wallets, state.transactions]
  );

  const currentPeriodLabel = useMemo(() => {
    return new Intl.DateTimeFormat('id-ID', {
      month: 'long',
      year: 'numeric',
    }).format(new Date());
  }, []);

  // Theme class sync on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.theme]);

  const openDownloadPortal = useCallback(() => {
    setShowDownloadPortal(true);
    if (window.location.hash !== '#download') {
      window.history.replaceState(null, '', '#download');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const closeDownloadPortal = useCallback(() => {
    setShowDownloadPortal(false);
    if (window.location.hash === '#download') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  // Auth listener & initial cloud hydration
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          setCloudSyncing(true);
          const cloud = await fetchUserCloudState(nextUser.uid);
          if (cloud) {
            setState((prev) => ({
              wallets: cloud.wallets ?? prev.wallets,
              transactions: cloud.transactions ?? prev.transactions,
              shortcuts: cloud.shortcuts ?? prev.shortcuts,
              goals: cloud.goals ?? prev.goals,
              bills: cloud.bills ?? prev.bills,
              debts: cloud.debts ?? prev.debts,
              settings: {
                ...prev.settings,
                ...(cloud.settings ?? {}),
                pinHash: prev.settings.pinHash,
              },
            }));
          }
        } catch {
          notify('Mode offline aktif (data lokal tetap tersimpan)');
        } finally {
          setCloudSyncing(false);
        }
      }
    });
    return unsub;
  }, [notify]);

  // Debounced auto-push to Firestore when signed in
  useEffect(() => {
    if (!user) return;
    if (syncDebounceRef.current) window.clearTimeout(syncDebounceRef.current);
    syncDebounceRef.current = window.setTimeout(() => {
      pushUserCloudState(user.uid, state).catch(() => {
        // Error already logged by handleFirestoreError
      });
    }, 1500);
    return () => {
      if (syncDebounceRef.current) window.clearTimeout(syncDebounceRef.current);
    };
  }, [state, user]);

  // Open or focus Catat Cepat cleanly depending on viewport and active tab
  const openQuickEntry = useCallback(
    (prefType?: TransactionType) => {
      if (prefType) {
        setTypeSignal((prev) => ({ type: prefType, seq: (prev?.seq ?? 0) + 1 }));
      }
      const isDesktopOverview = window.innerWidth >= 1280 && activeTab === 'overview';
      if (isDesktopOverview) {
        setFocusSignal((s) => s + 1);
      } else {
        setDrawerOpen(true);
        setFocusSignal((s) => s + 1);
      }
    },
    [activeTab]
  );

  // Keyboard shortcuts: H = privacy toggle, N = open/focus quick entry, Escape = close drawer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && drawerOpen) {
        setDrawerOpen(false);
        return;
      }
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';
      if (isTyping) return;

      if (e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setState((prev) => ({
          ...prev,
          settings: { ...prev.settings, privacyMode: !prev.settings.privacyMode },
        }));
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        openQuickEntry();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, openQuickEntry]);

  // Handlers
  const handleSaveTransaction = (payload: {
    id?: string;
    type: TransactionType;
    amount: number;
    walletId: string;
    toWalletId?: string;
    category: string;
    note: string;
    timestamp: string;
  }) => {
    if (payload.id) {
      setState((prev) => ({
        ...prev,
        transactions: prev.transactions.map((t) =>
          t.id === payload.id ? { ...payload, id: payload.id } : t
        ),
      }));
      setEditingTx(null);
      notify('Transaksi diperbarui');
    } else {
      const newTx: Transaction = {
        ...payload,
        id: makeId('tx'),
      };
      setState((prev) => ({
        ...prev,
        transactions: [newTx, ...prev.transactions],
      }));
      notify('Transaksi tersimpan');
    }
  };

  const handleDuplicateTx = (tx: Transaction) => {
    const now = new Date();
    const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const copy: Transaction = { ...tx, id: makeId('tx'), timestamp: ts };
    setState((prev) => ({ ...prev, transactions: [copy, ...prev.transactions] }));
    notify('Transaksi diduplikat');
  };

  const handleDeleteTx = (id: string) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
    }));
    if (editingTx?.id === id) setEditingTx(null);
    notify('Transaksi dihapus');
  };

  const handleEditTx = (tx: Transaction) => {
    setEditingTx(tx);
    const isDesktopOverview = window.innerWidth >= 1280 && activeTab === 'overview';
    if (!isDesktopOverview) {
      setDrawerOpen(true);
    }
    setFocusSignal((s) => s + 1);
  };

  const handleTriggerShortcut = (sc: QuickShortcut) => {
    const now = new Date();
    const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const tx: Transaction = {
      id: makeId('tx'),
      type: sc.type,
      amount: sc.amount,
      walletId: sc.walletId,
      category: sc.category,
      note: sc.label,
      timestamp: ts,
    };
    setState((prev) => ({ ...prev, transactions: [tx, ...prev.transactions] }));
    notify(`Tercatat: ${sc.label}`);
  };

  const handleSaveSplitBill = (payload: {
    title: string;
    totalAmount: number;
    perPerson: number;
    friends: string[];
    walletId: string;
  }) => {
    const now = new Date();
    const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const expenseTx: Transaction = {
      id: makeId('tx'),
      type: 'expense',
      amount: payload.totalAmount,
      walletId: payload.walletId,
      category: 'Makan & Minum',
      note: `Split Bill: ${payload.title}`,
      timestamp: ts,
    };

    const newDebts: DebtRecord[] = payload.friends.map((friend) => ({
      id: makeId('debt'),
      kind: 'receivable',
      person: friend,
      title: payload.title,
      amount: payload.perPerson,
      settled: false,
      walletId: payload.walletId,
    }));

    setState((prev) => ({
      ...prev,
      transactions: [expenseTx, ...prev.transactions],
      debts: [...newDebts, ...prev.debts],
    }));
    notify(`Split Bill disimpan + ${newDebts.length} piutang dibuat`);
  };

  const handleDepositGoal = (goalId: string, amount: number, walletId: string) => {
    const now = new Date();
    const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const goal = state.goals.find((g) => g.id === goalId);
    const tx: Transaction = {
      id: makeId('tx'),
      type: 'expense',
      amount,
      walletId,
      category: 'Lainnya',
      note: `Setor Celengan: ${goal?.name ?? 'Tabungan'}`,
      timestamp: ts,
    };

    setState((prev) => ({
      ...prev,
      transactions: [tx, ...prev.transactions],
      goals: prev.goals.map((g) =>
        g.id === goalId ? { ...g, currentAmount: g.currentAmount + amount } : g
      ),
    }));
    notify('Setoran celengan tercatat');
  };

  const handlePayBill = (bill: RecurringBill) => {
    const currentMonth = getYearMonth(new Date());
    const now = new Date();
    const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const tx: Transaction = {
      id: makeId('tx'),
      type: 'expense',
      amount: bill.amount,
      walletId: bill.walletId,
      category: bill.category,
      note: `Bayar Tagihan: ${bill.name}`,
      timestamp: ts,
    };

    setState((prev) => ({
      ...prev,
      transactions: [tx, ...prev.transactions],
      bills: prev.bills.map((b) =>
        b.id === bill.id ? { ...b, lastPaidMonth: currentMonth } : b
      ),
    }));
    notify(`Tagihan ${bill.name} dibayar`);
  };

  const handleSettleDebt = (debt: DebtRecord) => {
    const now = new Date();
    const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const tx: Transaction = {
      id: makeId('tx'),
      type: debt.kind === 'receivable' ? 'income' : 'expense',
      amount: debt.amount,
      walletId: debt.walletId ?? state.wallets[0]?.id ?? 'tunai',
      category: debt.kind === 'receivable' ? 'Pemasukan Lain' : 'Lainnya',
      note: `${debt.kind === 'receivable' ? 'Pelunasan piutang' : 'Bayar utang'} ${debt.person}: ${debt.title}`,
      timestamp: ts,
    };

    setState((prev) => ({
      ...prev,
      transactions: [tx, ...prev.transactions],
      debts: prev.debts.map((d) => (d.id === debt.id ? { ...d, settled: true } : d)),
    }));
    notify(`${debt.person} ditandai lunas`);
  };

  const handleSignInGoogle = async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      notify(`Terhubung sebagai ${cred.user.displayName || cred.user.email}`);
    } catch {
      notify('Login Google dibatalkan atau gagal');
    }
  };

  const handleSignOutGoogle = async () => {
    await signOut(auth);
    notify('Keluar dari Cloud Sync');
  };

  const handleSyncNow = async () => {
    if (!user) return;
    try {
      setCloudSyncing(true);
      await pushUserCloudState(user.uid, state);
      notify('Data tersinkron ke Cloud Firebase');
    } catch {
      notify('Gagal menyinkron ke Cloud');
    } finally {
      setCloudSyncing(false);
    }
  };

  const handlePullCloud = async () => {
    if (!user) return;
    try {
      setCloudSyncing(true);
      const cloud = await fetchUserCloudState(user.uid);
      if (cloud) {
        setState((prev) => ({
          wallets: cloud.wallets ?? prev.wallets,
          transactions: cloud.transactions ?? prev.transactions,
          shortcuts: cloud.shortcuts ?? prev.shortcuts,
          goals: cloud.goals ?? prev.goals,
          bills: cloud.bills ?? prev.bills,
          debts: cloud.debts ?? prev.debts,
          settings: {
            ...prev.settings,
            ...(cloud.settings ?? {}),
            pinHash: prev.settings.pinHash,
          },
        }));
        notify('Data Cloud berhasil dimuat');
      } else {
        notify('Belum ada data tersimpan di Cloud');
      }
    } finally {
      setCloudSyncing(false);
    }
  };

  const navItems: Array<{
    id: TabId;
    label: string;
    heading: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'overview',
      label: 'Ringkasan',
      heading: 'Ringkasan Keuangan',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: 'plans',
      label: 'Rencana',
      heading: 'Rencana & Tagihan',
      icon: <Compass className="w-4 h-4" />,
    },
    {
      id: 'stats',
      label: 'Statistik',
      heading: 'Statistik Arus Kas',
      icon: <BarChart3 className="w-4 h-4" />,
    },
    {
      id: 'history',
      label: 'Riwayat',
      heading: 'Riwayat Transaksi',
      icon: <History className="w-4 h-4" />,
    },
  ];

  const activeNav = navItems.find((item) => item.id === activeTab) ?? navItems[0];
  const nativeRuntime = isNativeAppRuntime();

  // Kunci akses lewat web browser: pengguna wajib mengunduh aplikasi Windows, macOS, atau Android.
  if (!nativeRuntime) {
    return <DownloadPortal nativeOnly />;
  }

  if (showDownloadPortal) {
    return (
      <>
        {state.settings.pinHash && !unlocked && (
          <PinLockOverlay
            expectedHash={state.settings.pinHash}
            onUnlock={() => setUnlocked(true)}
          />
        )}
        <DownloadPortal onOpenWebApp={closeDownloadPortal} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#070b0a] text-zinc-900 dark:text-zinc-100 flex">
      {/* PIN Lock */}
      {state.settings.pinHash && !unlocked && (
        <PinLockOverlay
          expectedHash={state.settings.pinHash}
          onUnlock={() => setUnlocked(true)}
        />
      )}

      {/* Desktop Fixed Left Sidebar Rail */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 sticky top-0 h-screen border-r border-zinc-200/80 dark:border-zinc-800/80 bg-white/95 dark:bg-[#0b100e] px-4 py-5 justify-between">
        <div className="space-y-6 overflow-y-auto pr-0.5">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="text-left px-1.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <CatatDuitLogo size={34} />
          </button>

          {/* Main Navigation */}
          <nav aria-label="Navigasi utama" className="space-y-1">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    active
                      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100/80 dark:hover:bg-zinc-900/70'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Quick Dompet Saya Sidebar Overview */}
          <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2.5">
            <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              Dompet Saya
            </div>
            <div className="space-y-1">
              {state.wallets.map((w) => {
                const bal = walletBalances[w.id] ?? 0;
                return (
                  <div
                    key={w.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs hover:bg-zinc-100/70 dark:hover:bg-zinc-900/70 transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0 text-zinc-600 dark:text-zinc-300">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: w.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate font-medium">{w.name}</span>
                    </div>
                    <span className="font-mono-nums font-semibold text-zinc-900 dark:text-zinc-100 shrink-0">
                      {formatRupiah(bal, { compact: true, masked: state.settings.privacyMode })}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Utility Dock */}
        <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2">
          <button
            type="button"
            onClick={openDownloadPortal}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/18 transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Unduh Aplikasi</span>
            </span>
            <span className="text-[10px] font-mono-nums opacity-80 shrink-0">Win · Mac · APK</span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium bg-zinc-100/80 dark:bg-zinc-900/80 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Cloud
                className={`w-3.5 h-3.5 shrink-0 ${
                  user ? 'text-emerald-500' : 'text-zinc-400'
                }`}
              />
              <span className="truncate">
                {user ? user.displayName || 'Cloud Aktif' : 'Hubungkan Cloud'}
              </span>
            </span>
            <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              {user ? 'Sync' : 'Masuk'}
            </span>
          </button>

          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, privacyMode: !prev.settings.privacyMode },
                }))
              }
              aria-label="Sembunyikan atau tampilkan saldo"
              title="Mode Privasi (H)"
              className="flex items-center justify-center py-2 rounded-xl bg-zinc-100/80 dark:bg-zinc-900/80 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              {state.settings.privacyMode ? (
                <EyeOff className="w-4 h-4 text-amber-500" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
                  },
                }))
              }
              aria-label="Ubah tema terang atau gelap"
              title="Ubah Tema"
              className="flex items-center justify-center py-2 rounded-xl bg-zinc-100/80 dark:bg-zinc-900/80 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              {state.settings.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Pengaturan aplikasi"
              title="Pengaturan"
              className="flex items-center justify-center py-2 rounded-xl bg-zinc-100/80 dark:bg-zinc-900/80 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col pb-20 lg:pb-10">
        {/* Contextual Top Bar */}
        <header className="sticky top-0 z-30 h-14 lg:h-16 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/90 dark:bg-[#070b0a]/90 backdrop-blur-md">
          <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
            {/* Mobile / Tablet Brand */}
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className="lg:hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg whitespace-nowrap shrink-0"
            >
              <CatatDuitLogo size={30} />
            </button>

            {/* Desktop Contextual Page Heading */}
            <div className="hidden lg:flex items-center gap-3 min-w-0">
              <h1 className="font-display text-lg font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 truncate">
                {activeNav.heading}
              </h1>
              <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">
                ·
              </span>
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 capitalize whitespace-nowrap">
                {currentPeriodLabel}
              </span>
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Mobile/Tablet Utility Buttons */}
              <div className="flex lg:hidden items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      settings: { ...prev.settings, privacyMode: !prev.settings.privacyMode },
                    }))
                  }
                  aria-label="Sembunyikan atau tampilkan saldo"
                  className="p-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300"
                >
                  {state.settings.privacyMode ? (
                    <EyeOff className="w-4 h-4 text-amber-500" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
                      },
                    }))
                  }
                  aria-label="Ubah tema terang atau gelap"
                  className="p-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300"
                >
                  {state.settings.theme === 'dark' ? (
                    <Sun className="w-4 h-4" />
                  ) : (
                    <Moon className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  aria-label="Pengaturan aplikasi"
                  className="p-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300"
                >
                  <Settings className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSplitBillOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 hover:border-sky-500/50 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
              >
                <Receipt className="w-3.5 h-3.5 text-sky-500" />
                Split Bill
              </button>

              <button
                type="button"
                onClick={() => openQuickEntry()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Catat
              </button>
            </div>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <div
            className={
              activeTab === 'overview'
                ? 'grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-6 items-start'
                : 'max-w-4xl mx-auto'
            }
          >
            <div className="min-w-0">
              {activeTab === 'overview' && (
                <OverviewView
                  wallets={state.wallets}
                  transactions={state.transactions}
                  shortcuts={state.shortcuts}
                  goals={state.goals}
                  bills={state.bills}
                  debts={state.debts}
                  monthlyLimit={state.settings.monthlyLimit}
                  privacyMode={state.settings.privacyMode}
                  onTriggerShortcut={handleTriggerShortcut}
                  onDeleteShortcut={(id) =>
                    setState((prev) => ({
                      ...prev,
                      shortcuts: prev.shortcuts.filter((s) => s.id !== id),
                    }))
                  }
                  onOpenShortcutModal={() => setShortcutModalOpen(true)}
                  onOpenSplitBill={() => setSplitBillOpen(true)}
                  onStartTransfer={() => openQuickEntry('transfer')}
                  onStartIncome={() => openQuickEntry('income')}
                  onUpdateLimit={(newLimit) => {
                    setState((prev) => ({
                      ...prev,
                      settings: { ...prev.settings, monthlyLimit: newLimit },
                    }));
                    notify('Limit bulanan diperbarui');
                  }}
                  onNavigateTab={setActiveTab}
                  onEditTx={handleEditTx}
                  onDuplicateTx={handleDuplicateTx}
                  onDeleteTx={handleDeleteTx}
                  onLoadDemo={() => {
                    const demo = createDemoState();
                    setState((prev) => ({
                      ...demo,
                      settings: { ...demo.settings, theme: prev.settings.theme },
                    }));
                    notify('Data contoh berhasil dimuat');
                  }}
                />
              )}

              {activeTab === 'plans' && (
                <PlansView
                  goals={state.goals}
                  bills={state.bills}
                  debts={state.debts}
                  wallets={state.wallets}
                  privacyMode={state.settings.privacyMode}
                  onOpenAddGoal={() => setAddGoalOpen(true)}
                  onDepositGoal={(goal) => setDepositGoal(goal)}
                  onDeleteGoal={(id) =>
                    setState((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== id) }))
                  }
                  onOpenAddBill={() => setAddBillOpen(true)}
                  onPayBill={handlePayBill}
                  onDeleteBill={(id) =>
                    setState((prev) => ({ ...prev, bills: prev.bills.filter((b) => b.id !== id) }))
                  }
                  onOpenAddDebt={() => setAddDebtOpen(true)}
                  onOpenSplitBill={() => setSplitBillOpen(true)}
                  onSettleDebt={handleSettleDebt}
                  onDeleteDebt={(id) =>
                    setState((prev) => ({ ...prev, debts: prev.debts.filter((d) => d.id !== id) }))
                  }
                />
              )}

              {activeTab === 'stats' && (
                <StatsView
                  transactions={state.transactions}
                  monthlyLimit={state.settings.monthlyLimit}
                  bills={state.bills}
                  goals={state.goals}
                  debts={state.debts}
                  privacyMode={state.settings.privacyMode}
                  onOpenRecapCard={() => setRecapOpen(true)}
                />
              )}

              {activeTab === 'history' && (
                <HistoryView
                  transactions={state.transactions}
                  wallets={state.wallets}
                  privacyMode={state.settings.privacyMode}
                  onEditTx={handleEditTx}
                  onDuplicateTx={handleDuplicateTx}
                  onDeleteTx={handleDeleteTx}
                />
              )}
            </div>

            {/* Right Docked Quick Entry Panel (XL Desktop Overview) */}
            {activeTab === 'overview' && (
              <aside className="hidden xl:block xl:sticky xl:top-22">
                <QuickEntryPanel
                  wallets={state.wallets}
                  editingTx={editingTx}
                  onCancelEdit={() => setEditingTx(null)}
                  onSaveTransaction={handleSaveTransaction}
                  focusSignal={focusSignal}
                  initialTypeSignal={typeSignal}
                />
              </aside>
            )}
          </div>
        </main>
      </div>

      {/* Mobile & Tablet Bottom Navigation (within 15% sticky height cap) */}
      <nav
        aria-label="Navigasi seluler"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 border-t border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-[#070b0a]/95 backdrop-blur-md grid grid-cols-4"
      >
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                active
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Slide-Over Quick Entry Drawer (Mobile/Tablet or Non-Overview Tabs) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs animate-cd-fade"
          role="dialog"
          aria-modal="true"
          aria-label="Catat Cepat"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-full max-w-md h-full animate-cd-drawer"
            onClick={(e) => e.stopPropagation()}
          >
            <QuickEntryPanel
              wallets={state.wallets}
              editingTx={editingTx}
              onCancelEdit={() => setEditingTx(null)}
              onSaveTransaction={handleSaveTransaction}
              focusSignal={focusSignal}
              initialTypeSignal={typeSignal}
              isDrawer
              onCloseDrawer={() => setDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Feature Modals */}
      {splitBillOpen && (
        <SplitBillModal
          wallets={state.wallets}
          onClose={() => setSplitBillOpen(false)}
          onSaveSplitBill={handleSaveSplitBill}
          onNotify={notify}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={state.settings}
          wallets={state.wallets}
          user={user}
          cloudSyncing={cloudSyncing}
          onClose={() => setSettingsOpen(false)}
          onUpdateSettings={(partial: Partial<AppSettings>) => {
            setState((prev) => ({ ...prev, settings: { ...prev.settings, ...partial } }));
            notify('Pengaturan diperbarui');
          }}
          onSetPin={(pin) => {
            setState((prev) => ({
              ...prev,
              settings: { ...prev.settings, pinHash: btoa(`cd_pin_${pin}`) },
            }));
            notify('PIN aplikasi diaktifkan');
          }}
          onClearPin={() => {
            setState((prev) => ({
              ...prev,
              settings: { ...prev.settings, pinHash: null },
            }));
            notify('PIN aplikasi dihapus');
          }}
          onAddWallet={(w: Omit<Wallet, 'id'>) => {
            const newW: Wallet = { ...w, id: makeId('wallet') };
            setState((prev) => ({ ...prev, wallets: [...prev.wallets, newW] }));
            notify(`Dompet ${newW.name} ditambahkan`);
          }}
          onDeleteWallet={(id) => {
            if (state.wallets.length <= 1) return;
            setState((prev) => ({
              ...prev,
              wallets: prev.wallets.filter((w) => w.id !== id),
            }));
            notify('Dompet dihapus');
          }}
          onSignInGoogle={handleSignInGoogle}
          onSignOutGoogle={handleSignOutGoogle}
          onSyncNow={handleSyncNow}
          onPullCloud={handlePullCloud}
          onLoadDemo={() => {
            const demo = createDemoState();
            setState((prev) => ({
              ...demo,
              settings: { ...demo.settings, theme: prev.settings.theme },
            }));
            notify('Data contoh dimuat');
          }}
          onExportJson={() => {
            const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `catat-duit-backup-${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            URL.revokeObjectURL(url);
            notify('Backup JSON diunduh');
          }}
          onResetAll={() => {
            const fresh = createInitialState();
            setState((prev) => ({
              ...fresh,
              settings: { ...fresh.settings, theme: prev.settings.theme },
            }));
            notify('Semua data direset');
          }}
          onOpenDownloadPortal={openDownloadPortal}
        />
      )}

      {recapOpen && (
        <RecapCardModal
          transactions={state.transactions}
          monthlyLimit={state.settings.monthlyLimit}
          bills={state.bills}
          goals={state.goals}
          debts={state.debts}
          privacyMode={state.settings.privacyMode}
          onClose={() => setRecapOpen(false)}
        />
      )}

      {shortcutModalOpen && (
        <ShortcutModal
          wallets={state.wallets}
          onClose={() => setShortcutModalOpen(false)}
          onAddShortcut={(sc) => {
            setState((prev) => ({
              ...prev,
              shortcuts: [...prev.shortcuts, { ...sc, id: makeId('sc') }],
            }));
            notify('Shortcut 1-Tap ditambahkan');
          }}
        />
      )}

      {addGoalOpen && (
        <AddGoalModal
          onClose={() => setAddGoalOpen(false)}
          onAddGoal={(g) => {
            setState((prev) => ({
              ...prev,
              goals: [...prev.goals, { ...g, id: makeId('goal') }],
            }));
            notify('Target celengan dibuat');
          }}
        />
      )}

      {depositGoal && (
        <DepositGoalModal
          goal={depositGoal}
          wallets={state.wallets}
          onClose={() => setDepositGoal(null)}
          onConfirmDeposit={handleDepositGoal}
        />
      )}

      {addBillOpen && (
        <AddBillModal
          wallets={state.wallets}
          onClose={() => setAddBillOpen(false)}
          onAddBill={(b) => {
            setState((prev) => ({
              ...prev,
              bills: [...prev.bills, { ...b, id: makeId('bill') }],
            }));
            notify('Tagihan rutin ditambahkan');
          }}
        />
      )}

      {addDebtOpen && (
        <AddDebtModal
          wallets={state.wallets}
          onClose={() => setAddDebtOpen(false)}
          onAddDebt={(d) => {
            setState((prev) => ({
              ...prev,
              debts: [{ ...d, id: makeId('debt') }, ...prev.debts],
            }));
            notify('Catatan utang/piutang disimpan');
          }}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-18 lg:bottom-auto lg:top-20 left-1/2 -translate-x-1/2 lg:left-auto lg:translate-x-0 lg:right-6 z-50 px-4 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold shadow-xl whitespace-nowrap animate-cd-rise"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CatatDuitApp />
    </ErrorBoundary>
  );
}
