import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Clock,
  Cloud,
  Download,
  Heart,
  Lock,
  ShieldCheck,
  Smartphone,
  Zap,
} from 'lucide-react';
import {
  APP_RELEASE_VERSION,
  detectUserPlatform,
  getPrimaryDownloadRelease,
  PLATFORM_RELEASES,
  SOCIABUZZ_SUPPORT_URL,
  type PlatformId,
  type PlatformRelease,
} from '../data/releases';
import { CatatDuitLogo } from './Logo';
import { SupportDownloadModal } from './SupportDownloadModal';

interface DownloadPortalProps {
  onOpenWebApp?: () => void;
  nativeOnly?: boolean;
}

const PlatformGlyph: React.FC<{ id: PlatformId; className?: string }> = ({
  id,
  className = 'w-6 h-6',
}) => {
  if (id === 'windows') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M3 5.5 10.5 4.4v7.1H3V5.5zm8.6-1.3L21 2.8v8.7h-9.4V4.2zM3 12.6h7.5v7.1L3 18.6v-6zm8.6 0H21v8.7l-9.4-1.4v-7.3z" />
      </svg>
    );
  }
  if (id === 'macos') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M16.36 12.7c.03 2.52 2.21 3.36 2.24 3.37-.02.06-.35 1.2-1.15 2.38-.69 1.02-1.41 2.04-2.54 2.06-1.11.02-1.47-.66-2.74-.66-1.27 0-1.67.64-2.72.68-1.09.04-1.92-1.1-2.62-2.12-1.43-2.06-2.52-5.82-1.05-8.37.73-1.26 2.03-2.06 3.44-2.08 1.08-.02 2.09.72 2.74.72.65 0 1.88-.9 3.17-.77.54.02 2.06.22 3.04 1.65-.08.05-1.82 1.06-1.81 3.16zM14.28 6.46c.58-.7.97-1.68.86-2.66-.83.03-1.84.56-2.44 1.25-.53.62-1 1.62-.87 2.58.93.07 1.87-.47 2.45-1.17z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85-.29-.15-.65-.06-.83.22l-1.88 3.24a11.46 11.46 0 0 0-8.94 0L5.65 5.67c-.19-.28-.54-.37-.83-.22-.3.16-.42.54-.26.85l1.84 3.18C3.92 10.84 2.26 13.38 2 16.36h20c-.26-2.98-1.92-5.52-4.4-6.88zM8.5 14.08a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm7 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2z" />
    </svg>
  );
};

export const DownloadPortal: React.FC<DownloadPortalProps> = ({
  onOpenWebApp,
  nativeOnly = false,
}) => {
  const recommendedId = useMemo(() => detectUserPlatform(), []);
  const recommendedRelease = useMemo(
    () => getPrimaryDownloadRelease(recommendedId),
    [recommendedId]
  );

  const [selectedRelease, setSelectedRelease] = useState<PlatformRelease | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const faqs = [
    {
      q: 'Apakah Catat Duit versi Windows dan Android benar-benar gratis?',
      a: 'Ya, seluruh fitur Catat Duit—termasuk multi-dompet, Split Bill otomatis, Celengan Impian, dan sinkronisasi cloud—gratis sepenuhnya tanpa iklan dan tanpa biaya langganan. Dukungan lewat SociaBuzz bersifat sukarela. Versi macOS juga sedang disiapkan (Coming Soon).',
    },
    {
      q: 'Apakah catatan keuangan antar HP Android dan PC Windows bisa tersinkron?',
      a: 'Bisa. Cukup masuk dengan akun Google yang sama di menu Pengaturan pada aplikasi Android maupun Windows (dan nantinya macOS). Data akan tersinkron otomatis lewat Firebase Firestore.',
    },
    {
      q: 'Bagaimana cara memasang file .apk di HP Android?',
      a: 'Setelah mengunduh paket .apk, ketuk file tersebut dari notifikasi atau Pengelola File, lalu aktifkan izin pasang aplikasi dari sumber tersebut ketika sistem Android memintanya.',
    },
  ];

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#070b0a] text-zinc-900 dark:text-zinc-100">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/90 dark:bg-[#070b0a]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg whitespace-nowrap shrink-0"
          >
            <CatatDuitLogo size={32} />
          </a>

          <nav
            aria-label="Navigasi halaman unduh"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600 dark:text-zinc-400"
          >
            <a
              href="#platform"
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Platform
            </a>
            <a
              href="#keunggulan"
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Keunggulan
            </a>
            <a
              href="#keamanan"
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Keamanan
            </a>
            <a
              href="#faq"
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              FAQ
            </a>
          </nav>

          <div className="shrink-0">
            {nativeOnly || !onOpenWebApp ? (
              <button
                type="button"
                onClick={() => setSelectedRelease(recommendedRelease)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white transition-all whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Aplikasi</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenWebApp}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white transition-all whitespace-nowrap shrink-0"
              >
                <span>Buka Web App</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Hero Section */}
        <section className="py-12 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-10 lg:gap-12 items-center">
          <div className="space-y-6 animate-cd-rise">
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tracking-wide">
              Aplikasi Eksklusif Desktop &amp; Seluler · Versi {APP_RELEASE_VERSION}
            </p>

            <h1
              className="font-display font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 leading-[1.08]"
              style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.5rem)', textWrap: 'balance' }}
            >
              Catat Duit di Windows, macOS, dan Android.
            </h1>

            <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-xl">
              {nativeOnly
                ? 'Catat Duit kini tersedia eksklusif sebagai aplikasi terpasang di perangkatmu. Kelola dompet tunai, rekening bank, e-wallet, split bill, hingga tagihan bulanan lebih cepat, bebas iklan, dan tetap jalan tanpa internet.'
                : 'Kelola dompet tunai, rekening bank, e-wallet, patungan split bill, hingga tagihan bulanan langsung dari aplikasi native yang cepat, bebas iklan, dan siap dipakai tanpa koneksi internet.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setSelectedRelease(recommendedRelease)}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl text-sm font-bold bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white transition-all whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>Unduh untuk {recommendedRelease.name}</span>
              </button>

              <a
                href="#platform"
                className="inline-flex items-center gap-1.5 px-4 py-3.5 rounded-2xl text-sm font-semibold text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/40 transition-colors whitespace-nowrap"
              >
                Pilih Platform Lain
              </a>
            </div>

            <div className="text-xs text-zinc-500 dark:text-zinc-400 flex flex-wrap items-center gap-2 font-mono-nums pt-1">
              <span>{recommendedRelease.formatLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{recommendedRelease.size}</span>
              <span aria-hidden="true">·</span>
              <span>Gratis selamanya</span>
            </div>
          </div>

          {/* Crisp Vector Multi-Device App Preview */}
          <div className="relative flex items-center justify-center lg:justify-end animate-cd-rise">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 rounded-full bg-emerald-500/12 blur-3xl"
            />
            <div className="relative w-full max-w-lg">
              {/* Desktop App Frame */}
              <div className="rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0d1512] shadow-2xl overflow-hidden">
                <div className="px-4 py-2.5 border-b border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between bg-zinc-50 dark:bg-[#0b100e]">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                  </div>
                  <span className="text-[11px] font-medium text-zinc-400">
                    Catat Duit Desktop
                  </span>
                  <span className="w-8" />
                </div>

                <div className="p-5 grid grid-cols-[148px_1fr] gap-4">
                  {/* Mini Sidebar */}
                  <div className="hidden sm:flex flex-col justify-between rounded-2xl bg-zinc-100/80 dark:bg-zinc-900/75 p-3 space-y-4">
                    <div className="space-y-2">
                      <div className="origin-left scale-[0.86]">
                        <CatatDuitLogo size={24} />
                      </div>
                      <div className="space-y-1.5 pt-2 text-[11px] font-semibold">
                        <div className="px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                          Ringkasan
                        </div>
                        <div className="px-2 py-1 text-zinc-500">Rencana</div>
                        <div className="px-2 py-1 text-zinc-500">Statistik</div>
                      </div>
                    </div>
                    <div className="text-[10px] font-mono-nums text-zinc-400">
                      Sync Aktif
                    </div>
                  </div>

                  {/* Mini Cockpit */}
                  <div className="col-span-2 sm:col-span-1 space-y-3">
                    <div className="rounded-2xl bg-zinc-100/80 dark:bg-zinc-900/75 p-4 space-y-1.5">
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Total Kekayaan Bersih
                      </div>
                      <div className="text-xl font-display font-extrabold font-mono-nums text-zinc-900 dark:text-zinc-50">
                        Rp 6.938.000
                      </div>
                      <div className="text-[11px] font-mono-nums text-emerald-600 dark:text-emerald-400">
                        +Rp 7.350.000 masuk bulan ini
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-xl bg-zinc-100/80 dark:bg-zinc-900/75 p-3">
                        <div className="text-[10px] text-zinc-500">Limit Aman</div>
                        <div className="text-xs font-bold font-mono-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                          12% terpakai
                        </div>
                      </div>
                      <div className="rounded-xl bg-zinc-100/80 dark:bg-zinc-900/75 p-3">
                        <div className="text-[10px] text-zinc-500">Skor Sehat</div>
                        <div className="text-xs font-bold font-mono-nums text-zinc-900 dark:text-zinc-100 mt-0.5">
                          94 / 100
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Overlapping Compact Android Phone Card */}
              <div className="hidden sm:block absolute -bottom-5 -right-3 w-44 rounded-3xl border border-zinc-200 dark:border-zinc-700/80 bg-white dark:bg-[#090d0c] p-3.5 shadow-2xl">
                <div className="flex items-center justify-between text-[10px] text-zinc-400 mb-2">
                  <span>Android App</span>
                  <Smartphone className="w-3 h-3 text-emerald-500" />
                </div>
                <div className="text-sm font-display font-extrabold font-mono-nums text-zinc-900 dark:text-zinc-50">
                  Rp 568.000
                </div>
                <div className="text-[10px] text-zinc-500 mb-2.5">Saldo E-Wallet</div>
                <div className="py-1.5 px-2.5 rounded-xl bg-emerald-600 text-white text-[10px] font-bold text-center">
                  + Catat Cepat 1-Tap
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Platform Picker */}
        <section id="platform" className="scroll-mt-18 py-12 sm:py-16 border-t border-zinc-200/80 dark:border-zinc-800/80 space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
              Pilih Penginstal Sesuai Perangkatmu
            </h2>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
              {nativeOnly
                ? 'Catat Duit hanya digunakan melalui aplikasi native di Windows, macOS, atau Android. Unduh sekali dan hubungkan sinkronisasi dengan satu akun Google.'
                : 'Semua versi memiliki fitur lengkap yang sama dan dapat dihubungkan lewat satu akun Google.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {PLATFORM_RELEASES.map((rel) => {
              const isComingSoon = Boolean(rel.comingSoon);
              const isRecommended = !isComingSoon && rel.id === recommendedRelease.id;
              return (
                <article
                  key={rel.id}
                  className={`rounded-3xl border bg-white dark:bg-[#0f1613] p-6 flex flex-col justify-between gap-6 transition-colors ${
                    isRecommended
                      ? 'border-emerald-500/60 dark:border-emerald-500/50'
                      : 'border-zinc-200 dark:border-zinc-800/90 hover:border-zinc-300 dark:hover:border-zinc-700'
                  } ${isComingSoon ? 'opacity-85' : ''}`}
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`w-12 h-12 rounded-2xl bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center shrink-0 ${
                          isComingSoon
                            ? 'text-zinc-500 dark:text-zinc-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        <PlatformGlyph id={rel.id} className="w-6 h-6" />
                      </div>
                      {isComingSoon ? (
                        <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                          Coming Soon
                        </span>
                      ) : isRecommended ? (
                        <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          Perangkatmu
                        </span>
                      ) : null}
                    </div>

                    <div className="space-y-1">
                      <h3 className="font-display text-xl font-bold text-zinc-900 dark:text-zinc-50">
                        {rel.name}
                      </h3>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400 flex flex-wrap items-center gap-1.5 font-mono-nums">
                        {isComingSoon ? (
                          <>
                            <span>Coming Soon</span>
                            <span aria-hidden="true">·</span>
                            <span>{rel.formatLabel}</span>
                          </>
                        ) : (
                          <>
                            <span>v{rel.version}</span>
                            <span aria-hidden="true">·</span>
                            <span>{rel.formatLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span>{rel.size}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {rel.requirements}
                    </p>
                  </div>

                  {isComingSoon ? (
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-900/70 text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 cursor-not-allowed whitespace-nowrap"
                    >
                      <Clock className="w-4 h-4" />
                      <span>Coming Soon</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelectedRelease(rel)}
                      className={`w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-xs font-bold active:scale-[0.98] transition-all whitespace-nowrap ${
                        isRecommended
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/50'
                      }`}
                    >
                      <Download className="w-4 h-4" />
                      <span>
                        {rel.id === 'android'
                          ? 'Unduh APK Android'
                          : `Unduh untuk ${rel.name}`}
                      </span>
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        {/* Core Capabilities (Editorial Numbered Bento) */}
        <section id="keunggulan" className="scroll-mt-18 py-12 sm:py-16 border-t border-zinc-200/80 dark:border-zinc-800/80 space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
              Dirancang untuk Pencatatan Cepat Tanpa Ribet
            </h2>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
              Tetap ringan dibuka di laptop maupun di genggaman saat sedang transaksi di luar.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 rounded-3xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0f1613] p-6 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <span>01. Kalkulator Ekspresi &amp; 1-Tap</span>
                <Zap className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-100">
                Ketik nominal layaknya pesan chat, langsung terhitung otomatis
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Cukup ketik <span className="font-mono-nums font-semibold">15k + 12k</span> atau
                tekan shortcut pengeluaran harian seperti Kopi Susu dan Isi Bensin dalam satu
                ketukan tanpa membuka form panjang.
              </p>
            </div>

            <div className="rounded-3xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0f1613] p-6 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-sky-600 dark:text-sky-400">
                <span>02. Split Bill Otomatis</span>
                <Cloud className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-100">
                Patungan rapi &amp; masuk daftar piutang
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Hitung pembagian pajak/ongkir, salin ringkasan untuk WhatsApp, dan catat tagihan
                teman secara otomatis.
              </p>
            </div>

            <div className="rounded-3xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0f1613] p-6 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-amber-600 dark:text-amber-400">
                <span>03. Radar Anggaran &amp; Tagihan</span>
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-100">
                Tahu jatah aman harian sebelum tanggal tua
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Pantau sisa batas pengeluaran bulanan, target celengan impian, serta jadwal tagihan
                rutin dalam satu layar.
              </p>
            </div>

            <div className="md:col-span-2 rounded-3xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0f1613] p-6 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <span>04. Sinkronisasi Lintas Perangkat</span>
                <Lock className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-100">
                Catat di Android saat di jalan, lanjut cek laporan lengkap di Windows atau Mac
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Data tetap tersimpan lokal saat sinyal mati dan langsung tercadangkan ke cloud
                pribadimu begitu perangkat kembali online.
              </p>
            </div>
          </div>
        </section>

        {/* Security & Transparency */}
        <section id="keamanan" className="scroll-mt-18 py-12 border-t border-zinc-200/80 dark:border-zinc-800/80">
          <div className="rounded-3xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0f1613] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                Privasi Keuanganmu Tetap Milikmu
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Dilengkapi kunci PIN lokal, mode privasi instan (tekan <kbd className="font-mono-nums font-bold">H</kbd> untuk
                menyamarkan saldo di tempat umum), serta opsi ekspor penuh CSV dan JSON kapan pun
                kamu butuh cadangan manual.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedRelease(recommendedRelease)}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-all whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Unduh Versi {recommendedRelease.name}</span>
            </button>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-18 py-12 border-t border-zinc-200/80 dark:border-zinc-800/80 space-y-6">
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
            Pertanyaan Umum
          </h2>

          <div className="divide-y divide-zinc-200 dark:divide-zinc-800/90 rounded-3xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0f1613] px-6">
            {faqs.map((item, idx) => {
              const open = openFaqIdx === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenFaqIdx(open ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform ${
                        open ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {open && (
                    <p className="mt-2.5 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed pr-6">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-zinc-200/80 dark:border-zinc-800/80 mt-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-500 dark:text-zinc-400">
          <div className="flex items-center gap-3">
            <CatatDuitLogo size={24} />
            <span aria-hidden="true">·</span>
            <span>Catat Duit v{APP_RELEASE_VERSION}</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a
              href={SOCIABUZZ_SUPPORT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              <Heart className="w-3.5 h-3.5" />
              Dukung di SociaBuzz
            </a>
            {!nativeOnly && onOpenWebApp ? (
              <button
                type="button"
                onClick={onOpenWebApp}
                className="font-semibold text-zinc-700 dark:text-zinc-300 hover:underline whitespace-nowrap"
              >
                Kembali ke Web App
              </button>
            ) : (
              <a
                href="#platform"
                className="font-semibold text-zinc-700 dark:text-zinc-300 hover:underline whitespace-nowrap"
              >
                Pilih Platform
              </a>
            )}
          </div>
        </div>
      </footer>

      {/* Support & Download Modal */}
      {selectedRelease && (
        <SupportDownloadModal
          release={selectedRelease}
          onClose={() => setSelectedRelease(null)}
          onOpenWebApp={
            !nativeOnly && onOpenWebApp
              ? () => {
                  setSelectedRelease(null);
                  onOpenWebApp();
                }
              : undefined
          }
        />
      )}
    </div>
  );
};
