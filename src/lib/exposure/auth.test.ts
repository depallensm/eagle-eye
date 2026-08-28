import { afterEach, describe, expect, it } from 'vitest';
import { verifyCollectorSecret } from './auth';

const original = process.env.EAGLE_EYE_COLLECTOR_SECRET;

afterEach(() => {
  if (original === undefined) delete process.env.EAGLE_EYE_COLLECTOR_SECRET;
  else process.env.EAGLE_EYE_COLLECTOR_SECRET = original;
});

describe('exposure collector authentication', () => {
  it('fails closed when the secret is absent or too short', () => {
    delete process.env.EAGLE_EYE_COLLECTOR_SECRET;
    expect(verifyCollectorSecret(new Request('https://example.test'))).toBe(false);
    process.env.EAGLE_EYE_COLLECTOR_SECRET = 'short';
    expect(verifyCollectorSecret(new Request('https://example.test', { headers: { Authorization: 'Bearer short' } }))).toBe(false);
  });

  it('accepts only an exact configured bearer value', () => {
    const secret = `collector-${crypto.randomUUID()}-${crypto.randomUUID()}`;
    process.env.EAGLE_EYE_COLLECTOR_SECRET = secret;
    expect(verifyCollectorSecret(new Request('https://example.test', { headers: { Authorization: `Bearer ${secret}` } }))).toBe(true);
    expect(verifyCollectorSecret(new Request('https://example.test', { headers: { Authorization: `Bearer ${secret}x` } }))).toBe(false);
  });
});

