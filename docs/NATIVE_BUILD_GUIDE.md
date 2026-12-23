# Panduan Build Aplikasi Native Catat Duit (Windows, macOS, Android)

Web publik sekarang **khusus berfungsi sebagai portal unduhan**. Pengunjung browser tidak dapat menggunakan Catat Duit langsung lewat web, melainkan harus mengunduh versi aplikasi native:
- **Windows (`.exe`)** dan **macOS (`.dmg`)** melalui **Tauri v2** (`src-tauri/`)
- **Android (`.apk`)** melalui **Capacitor** (`capacitor.config.json`)

Link dukungan SociaBuzz sudah terhubung ke: `https://sociabuzz.com/nodbyid/tribe`

---

## Cara 1: Build Otomatis via GitHub Actions (Tanpa Install Tools Lokal)
Proyek ini sudah dilengkapi workflow `.github/workflows/build-releases.yml`:
1. Push proyek ini ke repositori GitHub.
2. Buka tab **Actions** > **Build Native Apps (Windows, macOS, Android)** > klik **Run workflow** (atau push tag seperti `v2.4.0`).
3. Unduh hasil build `.exe`, `.dmg`, dan `.apk` dari bagian **Artifacts** workflow.
4. Unggah ke GitHub Releases / CDN, lalu isi URL masing-masing di `PLATFORM_RELEASES` pada `src/data/releases.ts`.

---

## Cara 2: Build Lokal di Komputer Sendiri

> Penting: Selalu gunakan `npm run build:native` (bukan `npm run build`) agar bundle yang masuk ke aplikasi native mengaktifkan mode aplikasi penuh (tidak terkunci ke portal unduhan).

### A. Build Windows (`.exe`) & macOS (`.dmg`) — Tauri
Prasyarat: Rust (`rustup`) terpasang di mesin build.
```bash
npm install
npm install -D @tauri-apps/cli
npx tauri build
```
*(Konfigurasi `src-tauri/tauri.conf.json` sudah otomatis menjalankan `npm run build:native` sebelum mengemas binary.)*

### B. Build Android (`.apk`) — Capacitor
Prasyarat: Android Studio & JDK 17+.
```bash
npm install
npm install @capacitor/core @capacitor/android
npm install -D @capacitor/cli
npm run build:native
npx cap add android
npx cap sync android
npx cap open android
```
Di Android Studio, pilih **Build > Build Bundle(s) / APK(s) > Build APK(s)** untuk menghasilkan `.apk`.
