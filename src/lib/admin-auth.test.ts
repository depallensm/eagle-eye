import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createAdminSession, getAdminConfiguration, validateAdminCredentials, verifyAdminSession } from './admin-auth';

const originalEnv = { ...process.env };
const testUsername = `test-operator-${crypto.randomUUID()}`;
const testPassword = `test-password-${crypto.randomUUID()}`;
const testSessionSecret = `${crypto.randomUUID()}${crypto.randomUUID()}`;

describe('admin authentication', () => {
  beforeEach(() => {
    process.env.EAGLE_EYE_ADMIN_USERNAME = testUsername;
    process.env.EAGLE_EYE_ADMIN_PASSWORD = testPassword;
    process.env.EAGLE_EYE_ADMIN_SESSION_SECRET = testSessionSecret;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('requires a strong enough password and signing secret', () => {
    expect(getAdminConfiguration().configured).toBe(true);
    process.env.EAGLE_EYE_ADMIN_SESSION_SECRET = 'short';
    expect(getAdminConfiguration().configured).toBe(false);
  });

  it('validates configured credentials', () => {
    expect(validateAdminCredentials(testUsername, testPassword)).toBe(true);
    expect(validateAdminCredentials(testUsername, `wrong-${testPassword}`)).toBe(false);
  });

  it('signs, verifies, expires, and rejects tampered sessions', () => {
    const now = 1_800_000_000_000;
    const token = createAdminSession(testUsername, now);
    expect(verifyAdminSession(token, now + 1_000)?.username).toBe(testUsername);
    expect(verifyAdminSession(`${token}tampered`, now + 1_000)).toBeNull();
    expect(verifyAdminSession(token, now + 9 * 60 * 60 * 1000)).toBeNull();
  });
});
