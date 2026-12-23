import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isNativeAppRuntime,
  PLATFORM_RELEASES,
  SOCIABUZZ_SUPPORT_URL,
} from './releases.ts';

test('SociaBuzz support URL points to nodbyid tribe', () => {
  assert.equal(SOCIABUZZ_SUPPORT_URL, 'https://sociabuzz.com/nodbyid/tribe');
});

test('All three native release targets are configured', () => {
  const ids = PLATFORM_RELEASES.map((r) => r.id);
  assert.deepEqual(ids, ['windows', 'macos', 'android']);
});

test('isNativeAppRuntime defaults to false outside Tauri/Capacitor shells', () => {
  assert.equal(isNativeAppRuntime(), false);
});
