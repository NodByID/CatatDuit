import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getPrimaryDownloadRelease,
  isNativeAppRuntime,
  PLATFORM_RELEASES,
  SOCIABUZZ_SUPPORT_URL,
} from './releases.ts';

test('SociaBuzz support URL points to nodbyid tribe', () => {
  assert.equal(SOCIABUZZ_SUPPORT_URL, 'https://sociabuzz.com/nodbyid/tribe');
});

test('Windows and Android releases point to official v2.4.0 GitHub Release binaries and macOS is Coming Soon', () => {
  const win = PLATFORM_RELEASES.find((r) => r.id === 'windows');
  const mac = PLATFORM_RELEASES.find((r) => r.id === 'macos');
  const android = PLATFORM_RELEASES.find((r) => r.id === 'android');

  assert.equal(
    win?.downloadUrl,
    'https://github.com/NodByID/CatatDuit/releases/download/v2.4.0/Catat.Duit_2.4.0_x64-setup.exe'
  );
  assert.equal(
    android?.downloadUrl,
    'https://github.com/NodByID/CatatDuit/releases/download/v2.4.0/Catat.Duit.apk'
  );
  assert.equal(mac?.comingSoon, true);
  assert.equal(mac?.downloadUrl, null);
});

test('getPrimaryDownloadRelease skips Coming Soon platforms', () => {
  const fallback = getPrimaryDownloadRelease('macos');
  assert.equal(fallback.comingSoon ?? false, false);
  assert.equal(fallback.id, 'windows');
  assert.equal(getPrimaryDownloadRelease('android').id, 'android');
});

test('isNativeAppRuntime defaults to false outside Tauri/Capacitor shells', () => {
  assert.equal(isNativeAppRuntime(), false);
});
