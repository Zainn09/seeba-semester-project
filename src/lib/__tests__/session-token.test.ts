import { describe, expect, it } from 'vitest';
import { decodeSessionToken, encodeSession, type SessionPayload } from '@/lib/session-token';

const future = (): SessionPayload => ({
  uid: 'user-123',
  role: 'ADMIN',
  exp: Date.now() + 60_000,
});

describe('session tokens', () => {
  it('round-trips a valid payload', () => {
    const token = encodeSession(future());
    const decoded = decodeSessionToken(token);
    expect(decoded?.uid).toBe('user-123');
    expect(decoded?.role).toBe('ADMIN');
  });

  it('rejects a tampered payload', () => {
    const token = encodeSession(future());
    const [body, sig] = token.split('.');
    const forged = Buffer.from(JSON.stringify({ uid: 'evil', role: 'ADMIN', exp: Date.now() + 60_000 })).toString('base64url');
    expect(decodeSessionToken(`${forged}.${sig}`)).toBeNull();
    expect(decodeSessionToken(`${body}x.${sig}`)).toBeNull();
  });

  it('rejects an expired token', () => {
    const token = encodeSession({ uid: 'u', role: 'CUSTOMER', exp: Date.now() - 1000 });
    expect(decodeSessionToken(token)).toBeNull();
  });

  it('rejects garbage and missing tokens', () => {
    expect(decodeSessionToken(undefined)).toBeNull();
    expect(decodeSessionToken('')).toBeNull();
    expect(decodeSessionToken('no-dot-here')).toBeNull();
    expect(decodeSessionToken('a.b')).toBeNull();
  });
});
