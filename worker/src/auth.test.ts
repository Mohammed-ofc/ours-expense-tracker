import { describe, it, expect } from 'vitest';
import {
  sha256Hex,
  constantTimeCompare,
  createSessionToken,
  verifySessionToken,
  getCookie,
  makeSessionCookie,
  makeLogoutCookie,
} from './auth';

describe('Cloudflare Worker Auth', () => {
  it('correctly hashes password with sha256', async () => {
    const hash = await sha256Hex('testpassword');
    expect(hash).toHaveLength(64);
    // Consistent hashing
    const hash2 = await sha256Hex('testpassword');
    expect(hash).toBe(hash2);
  });

  it('performs constant time string comparison safely', () => {
    expect(constantTimeCompare('secret123', 'secret123')).toBe(true);
    expect(constantTimeCompare('secret123', 'wrong123')).toBe(false);
    expect(constantTimeCompare('short', 'longerstring')).toBe(false);
  });

  it('signs and verifies session tokens', async () => {
    const secret = 'super-secret-key-at-least-32-chars-long';
    const token = await createSessionToken('Salludharsha', secret);
    expect(token).toContain('.');

    const payload = await verifySessionToken(token, secret);
    expect(payload).not.toBeNull();
    expect(payload?.username).toBe('Salludharsha');
    expect(payload?.exp).toBeGreaterThan(Date.now());
  });

  it('rejects tampered session tokens or wrong secret', async () => {
    const secret = 'super-secret-key-at-least-32-chars-long';
    const token = await createSessionToken('Salludharsha', secret);

    const [payloadStr, sig] = token.split('.');
    const decoded = JSON.parse(atob(payloadStr));
    decoded.username = 'attacker';
    const tamperedPayload = btoa(JSON.stringify(decoded));
    const tamperedToken = `${tamperedPayload}.${sig}`;

    const resultTampered = await verifySessionToken(tamperedToken, secret);
    expect(resultTampered).toBeNull();

    const resultWrongSecret = await verifySessionToken(token, 'different-secret-key-1234567890');
    expect(resultWrongSecret).toBeNull();
  });

  it('parses and creates secure cookies', () => {
    const cookieHeader = 'other=123; ours_session=token_abc_xyz; theme=dark';
    const extracted = getCookie(cookieHeader, 'ours_session');
    expect(extracted).toBe('token_abc_xyz');

    const created = makeSessionCookie('my_token', true);
    expect(created).toContain('ours_session=my_token');
    expect(created).toContain('HttpOnly');
    expect(created).toContain('Secure');
    expect(created).toContain('SameSite=None');

    const logout = makeLogoutCookie(true);
    expect(logout).toContain('Max-Age=0');
  });
});
