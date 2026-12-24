export type PlatformId = 'windows' | 'macos' | 'android';

export interface PlatformRelease {
  id: PlatformId;
  name: string;
  osLabel: string;
  formatLabel: string;
  fileName: string;
  version: string;
  size: string;
  requirements: string;
  sha256: string;
  installTip: string;
  /** Isi dengan URL langsung ke installer (.exe / .dmg / .apk), misal dari GitHub Releases. */
  downloadUrl: string | null;
  /** Tandai true jika platform masih dalam persiapan / Coming Soon. */
  comingSoon?: boolean;
}

/** URL halaman SociaBuzz resmi Catat Duit. */
export const SOCIABUZZ_SUPPORT_URL = 'https://sociabuzz.com/nodbyid/tribe';

export const APP_RELEASE_VERSION = '2.4.0';

/** Web browser dikunci ke portal unduhan; aplikasi penuh hanya berjalan di container native (Tauri / Capacitor). */
export function isNativeAppRuntime(): boolean {
  const viteEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  if (viteEnv?.VITE_APP_TARGET === 'native') {
    return true;
  }
  if (typeof window === 'undefined') {
    return false;
  }
  const win = window as unknown as {
    __TAURI_INTERNALS__?: unknown;
    __TAURI__?: unknown;
    Capacitor?: { isNativePlatform?: () => boolean };
  };
  if (Boolean(win.__TAURI_INTERNALS__) || Boolean(win.__TAURI__)) {
    return true;
  }
  if (typeof win.Capacitor?.isNativePlatform === 'function' && win.Capacitor.isNativePlatform()) {
    return true;
  }
  return false;
}

export const PLATFORM_RELEASES: PlatformRelease[] = [
  {
    id: 'windows',
    name: 'Windows',
    osLabel: 'Windows 10 / 11',
    formatLabel: 'Installer .exe (64-bit)',
    fileName: 'Catat.Duit_2.4.0_x64-setup.exe',
    version: APP_RELEASE_VERSION,
    size: '2,4 MB',
    requirements: 'Windows 10 atau 11 · x64 / ARM64 · Tauri Native',
    sha256: '',
    installTip:
      'Jalankan file .exe setelah unduhan selesai. Jika muncul peringatan SmartScreen, pilih "More info" lalu "Run anyway".',
    downloadUrl:
      'https://github.com/NodByID/CatatDuit/releases/download/v2.4.0/Catat.Duit_2.4.0_x64-setup.exe',
  },
  {
    id: 'macos',
    name: 'macOS',
    osLabel: 'Apple Silicon & Intel',
    formatLabel: 'Universal .dmg',
    fileName: 'CatatDuit-2.4.0-universal.dmg',
    version: APP_RELEASE_VERSION,
    size: 'Segera hadir',
    requirements: 'macOS 12 Monterey atau lebih baru · Dalam persiapan rilis',
    sha256: '',
    installTip:
      'Versi macOS sedang disiapkan dan akan segera tersedia untuk diunduh.',
    downloadUrl: null,
    comingSoon: true,
  },
  {
    id: 'android',
    name: 'Android',
    osLabel: 'Android 8.0+',
    formatLabel: 'Paket .apk',
    fileName: 'Catat.Duit.apk',
    version: APP_RELEASE_VERSION,
    size: '5,3 MB',
    requirements: 'Android 8.0 Oreo ke atas · ARM64 & ARMv7',
    sha256: '',
    installTip:
      'Buka file .apk dari Pengelola File, lalu izinkan pemasangan aplikasi dari sumber browser saat diminta Android.',
    downloadUrl:
      'https://github.com/NodByID/CatatDuit/releases/download/v2.4.0/Catat.Duit.apk',
  },
];

export function detectUserPlatform(): PlatformId {
  if (typeof navigator === 'undefined') return 'windows';
  const ua = navigator.userAgent.toLowerCase();
  if (/android/.test(ua)) return 'android';
  if (/macintosh|mac os x/.test(ua) && !/iphone|ipad/.test(ua)) return 'macos';
  return 'windows';
}

export function getPrimaryDownloadRelease(preferredId: PlatformId = detectUserPlatform()): PlatformRelease {
  const matched = PLATFORM_RELEASES.find((r) => r.id === preferredId && !r.comingSoon);
  if (matched) return matched;
  return PLATFORM_RELEASES.find((r) => !r.comingSoon) ?? PLATFORM_RELEASES[0];
}
