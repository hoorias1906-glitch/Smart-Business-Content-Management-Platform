import { describe, it, expect } from 'vitest';
import {
  toBase32,
  fromBase32,
  generateTwoFactorSecret,
  generateTOTP,
  verifyTOTP,
  buildOtpAuthUri,
  generateBackupCodes,
  hashBackupCode,
} from '../../utils/twoFactor.js';

describe('Two-Factor Authentication (TOTP) unit tests', () => {
  it('encodes and decodes Base32 buffers accurately', () => {
    const original = Buffer.from('SBCMP-2FA-TEST-KEY');
    const encoded = toBase32(original);
    const decoded = fromBase32(encoded);
    expect(decoded.equals(original)).toBe(true);
  });

  it('rejects invalid Base32 characters', () => {
    expect(() => fromBase32('INVALID!123')).toThrow('Invalid Base32 character');
  });

  it('generates 6-digit TOTP codes and verifies within ±1 time step', () => {
    const secret = generateTwoFactorSecret();
    const now = 1_750_000_000_000;
    const code = generateTOTP(secret, 0, now);

    expect(code).toMatch(/^\d{6}$/);
    expect(verifyTOTP(secret, code, 1, now)).toBe(true);
    expect(verifyTOTP(secret, code, 1, now + 30_000)).toBe(true);
    expect(verifyTOTP(secret, code, 0, now + 60_000)).toBe(false);
    expect(verifyTOTP(secret, '00000a', 1, now)).toBe(false);
  });

  it('builds a valid otpauth:// URI', () => {
    const uri = buildOtpAuthUri('admin@sbcmp.com', 'JBSWY3DPEHPK3PXP', 'SBCMP');
    expect(uri).toContain('otpauth://totp/');
    expect(uri).toContain('secret=JBSWY3DPEHPK3PXP');
    expect(uri).toContain('issuer=SBCMP');
  });

  it('generates unique backup codes with matching SHA-256 hashes', () => {
    const { plainCodes, hashedCodes } = generateBackupCodes(6);
    expect(plainCodes).toHaveLength(6);
    expect(hashedCodes).toHaveLength(6);
    expect(plainCodes[0]).toMatch(/^[A-F0-9]{4}-[A-F0-9]{4}$/);
    expect(hashBackupCode(plainCodes[0])).toBe(hashedCodes[0]);
  });
});
