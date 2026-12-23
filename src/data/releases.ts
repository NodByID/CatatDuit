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
    fileName: 'CatatDuit-Setup-2.4.0-x64.exe',
    version: APP_RELEASE_VERSION,
    size: '14,2 MB',
    requirements: 'Windows 10 atau 11 · x64 / ARM64 · Tauri Native',
    sha256: 'e3b0c44298fc1c149afbf4c8996fb924',
    installTip:
      'Jalankan file .exe setelah unduhan selesai. Jika muncul peringatan SmartScreen, pilih "More info" lalu "Run anyway".',
    downloadUrl: null,
  },
  {
    id: 'macos',
    name: 'macOS',
    osLabel: 'Apple Silicon & Intel',
    formatLabel: 'Universal .dmg',
    fileName: 'CatatDuit-2.4.0-universal.dmg',
    version: APP_RELEASE_VERSION,
    size: '16,8 MB',
    requirements: 'macOS 12 Monterey atau lebih baru · Universal Binary',
    sha256: '8f434346648f6b96df89dda901c5176b',
    installTip:
      'Buka file .dmg lalu seret ikon Catat Duit ke folder Applications. Data lokal tetap aman saat memperbarui versi.',
    downloadUrl: null,
  },
  {
    id: 'android',
    name: 'Android',
    osLabel: 'Android 8.0+',
    formatLabel: 'Paket .apk',
    fileName: 'CatatDuit-2.4.0-release.apk',
    version: APP_RELEASE_VERSION,
    size: '11,5 MB',
    requirements: 'Android 8.0 Oreo ke atas · ARM64 & ARMv7',
    sha256: '2c26b46b68ffc68ff99b453c1d304134',
    installTip:
      'Buka file .apk dari Pengelola File, lalu izinkan pemasangan aplikasi dari sumber browser saat diminta Android.',
    downloadUrl: null,
  },
];

export function detectUserPlatform(): PlatformId {
  if (typeof navigator === 'undefined') return 'windows';
  const ua = navigator.userAgent.toLowerCase();
  if (/android/.test(ua)) return 'android';
  if (/macintosh|mac os x/.test(ua) && !/iphone|ipad/.test(ua)) return 'macos';
  return 'windows';
}
