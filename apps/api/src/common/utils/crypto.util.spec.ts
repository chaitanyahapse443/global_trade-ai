import {
  generateOpaqueToken,
  isUuid,
  normalizeEmail,
  sha256Hex,
  timingSafeStringEqual,
} from './crypto.util';

describe('crypto.util', () => {
  it('generates distinct opaque tokens and deterministic SHA-256 hashes', () => {
    const t1 = generateOpaqueToken(32);
    const t2 = generateOpaqueToken(32);
    expect(t1).not.toBe(t2);
    expect(t1.length).toBeGreaterThanOrEqual(40);
    expect(sha256Hex('abc')).toBe(sha256Hex('abc'));
    expect(sha256Hex('abc').length).toBe(64);
  });

  it('performs timing-safe string comparison and email/uuid checks', () => {
    expect(timingSafeStringEqual('secret', 'secret')).toBe(true);
    expect(timingSafeStringEqual('secret', 'secreX')).toBe(false);
    expect(timingSafeStringEqual('short', 'much-longer')).toBe(false);
    expect(normalizeEmail('  Alice@Example.COM ')).toBe('alice@example.com');
    expect(isUuid('20000000-0000-4000-8000-000000000001')).toBe(true);
    expect(isUuid('not-a-uuid')).toBe(false);
  });
});
