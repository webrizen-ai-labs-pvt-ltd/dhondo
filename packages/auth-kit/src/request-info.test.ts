import { describe, expect, test } from 'bun:test';
import { describeDevice, safeNextPath } from './request-info';

describe('safeNextPath', () => {
  test('keeps paths on this site', () => {
    expect(safeNextPath('/account?tab=sessions')).toBe('/account?tab=sessions');
  });

  test('blocks other sites', () => {
    for (const bad of ['//evil.com', 'https://evil.com', '/\\evil.com', 'evil', '', null]) {
      expect(safeNextPath(bad, '/home')).toBe('/home');
    }
  });
});

describe('describeDevice', () => {
  test('names common browsers', () => {
    expect(
      describeDevice(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
      ),
    ).toBe('Chrome on Windows');
    expect(
      describeDevice(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
      ),
    ).toBe('Safari on iOS');
  });
});
