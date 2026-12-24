import React, { useEffect, useState } from 'react';
import { CheckCircle2, Coffee, Download, ExternalLink, Heart, ShieldCheck, X } from 'lucide-react';
import { SOCIABUZZ_SUPPORT_URL, type PlatformRelease } from '../data/releases';

interface SupportDownloadModalProps {
  release: PlatformRelease;
  onClose: () => void;
  onOpenWebApp?: () => void;
}

function triggerReleaseDownload(release: PlatformRelease) {
  if (release.downloadUrl) {
    const a = document.createElement('a');
    a.href = release.downloadUrl;
    a.download = release.fileName;
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  }

  // Fallback informative release card file when binary CDN link is not attached yet
  const summaryText = [
    `CATAT DUIT — PAKET RILIS RESMI v${release.version}`,
    `================================================`,
    `Platform       : ${release.name} (${release.osLabel})`,
    `Nama File      : ${release.fileName}`,
    `Format         : ${release.formatLabel}`,
    `Ukuran         : ${release.size}`,
    `Kebutuhan      : ${release.requirements}`,
    `SHA-256        : ${release.sha256}`,
    ``,
    `Catatan Instalasi:`,
    release.installTip,
    ``,
    `Catatan Rilis:`,
    `Tautan binary langsung belum ditautkan pada manifest rilis ini.`,
    `Silakan ikuti panduan di docs/NATIVE_BUILD_GUIDE.md untuk mengemas`,
    `installer .exe / .dmg / .apk lalu tautkan di src/data/releases.ts.`,
  ].join('\n');

  const blob = new Blob([summaryText], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `CatatDuit-${release.id}-v${release.version}-Info.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const SupportDownloadModal: React.FC<SupportDownloadModalProps> = ({
  release,
  onClose,
  onOpenWebApp,
}) => {
  const [downloadedWith, setDownloadedWith] = useState<'support' | 'direct' | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSupportAndDownload = () => {
    triggerReleaseDownload(release);
    setDownloadedWith('support');
  };

  const handleDirectDownload = () => {
    triggerReleaseDownload(release);
    setDownloadedWith('direct');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-cd-fade"
      role="dialog"
      aria-modal="true"
      aria-label={`Unduh Catat Duit untuk ${release.name}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0f1613] shadow-2xl overflow-hidden animate-cd-rise"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-zinc-100 dark:border-zinc-800/80">
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-50 truncate">
              {downloadedWith ? 'Unduhan Disiapkan' : `Unduh untuk ${release.name}`}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-nums truncate">
              {release.fileName} · {release.size}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog unduhan"
            className="p-1.5 rounded-xl text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 dark:text-zinc-400 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        {downloadedWith === null ? (
          <div className="p-6 space-y-5">
            {/* Respectful, zero-pressure support message */}
            <div className="rounded-2xl bg-zinc-100/80 dark:bg-zinc-900/75 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                <Coffee className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
                <span>Dukung Pengembangan Catat Duit?</span>
              </div>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                Catat Duit <strong>100% gratis tanpa iklan dan tanpa langganan</strong>. Kalau
                aplikasi ini membantumu mengatur keuangan harian, kamu boleh traktir kopi lewat{' '}
                <strong>SociaBuzz</strong>. Tidak ingin donasi? Tidak masalah sama sekali—langsung
                unduh di bawah.
              </p>
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400 flex flex-wrap items-center gap-2 pt-0.5">
                <span>Saran traktiran sukarela:</span>
                <span className="font-mono-nums text-zinc-700 dark:text-zinc-300">
                  Rp 10.000 · Rp 25.000 · Seikhlasnya
                </span>
              </div>
            </div>

            {/* Two non-coercive choices */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href={SOCIABUZZ_SUPPORT_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleSupportAndDownload}
                className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white transition-all whitespace-nowrap text-center"
              >
                <Heart className="w-4 h-4 shrink-0" />
                <span>Dukung via SociaBuzz &amp; Unduh</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
              </a>

              <button
                type="button"
                onClick={handleDirectDownload}
                className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 hover:border-emerald-500/50 active:scale-[0.98] transition-all whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Langsung Unduh Tanpa Donasi</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-5 animate-cd-rise">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  {release.downloadUrl
                    ? downloadedWith === 'support'
                      ? 'Terima kasih banyak atas dukunganmu!'
                      : `Paket ${release.name} mulai diunduh`
                    : 'Info rilis diunduh (binary belum ditautkan)'}
                </h4>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {release.downloadUrl
                    ? release.installTip
                    : `Link ${release.formatLabel} belum diisi di src/data/releases.ts. Jalankan build native (Tauri / Capacitor atau GitHub Actions) lalu unggah file binary-nya agar tombol ini langsung mengunduh aplikasi.`}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-zinc-100/80 dark:bg-zinc-900/75 px-4 py-3 space-y-1 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-zinc-800 dark:text-zinc-200">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Sumber Rilis Resmi</span>
              </div>
              <div className="font-mono-nums text-[11px] text-zinc-500 dark:text-zinc-400 break-words">
                Versi {release.version} · {release.fileName} · GitHub Releases (NodByID/CatatDuit)
              </div>
            </div>

            <div
              className={`flex flex-wrap items-center gap-2.5 ${
                onOpenWebApp ? 'justify-between' : 'justify-end'
              }`}
            >
              {onOpenWebApp && (
                <button
                  type="button"
                  onClick={onOpenWebApp}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/12 hover:bg-emerald-500/20 transition-colors whitespace-nowrap"
                >
                  Buka Web App Sekarang
                </button>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => triggerReleaseDownload(release)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/40 transition-colors whitespace-nowrap"
                >
                  Unduh Ulang
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 transition-colors whitespace-nowrap"
                >
                  Selesai
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
