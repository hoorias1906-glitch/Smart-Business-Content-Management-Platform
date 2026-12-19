import crypto from 'node:crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

/**
 * Encode a Buffer into an uppercase RFC 4648 Base32 string (without padding).
 */
export const toBase32 = (buffer) => {
  let bits = 0;
  let value = 0;
  let output = '';

  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
};

/**
 * Decode an RFC 4648 Base32 string into a Buffer.
 */
export const fromBase32 = (base32) => {
  const clean = String(base32 || '')
    .toUpperCase()
    .replace(/=+$/g, '')
    .replace(/\s+/g, '');

  let bits = 0;
  let value = 0;
  const bytes = [];

  for (const char of clean) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) {
      throw new Error('Invalid Base32 character in 2FA secret');
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
};

/**
 * Generate a cryptographically random Base32 TOTP secret.
 */
export const generateTwoFactorSecret = (byteLength = 20) => {
  return toBase32(crypto.randomBytes(byteLength));
};

/**
 * Generate a 6-digit RFC 6238 TOTP code for the given Base32 secret and step offset.
 */
export const generateTOTP = (secret, windowOffset = 0, timestampMs = Date.now()) => {
  const key = fromBase32(secret);
  const counter = Math.floor(timestampMs / 1000 / 30) + windowOffset;
  const counterBuffer = Buffer.alloc(8);
  counterBuffer.writeBigUInt64BE(BigInt(counter));

  const hmac = crypto.createHmac('sha1', key).update(counterBuffer).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return String(binary % 1_000_000).padStart(6, '0');
};

/**
 * Verify a 6-digit TOTP code against a Base32 secret (default tolerance ±1 step = ±30s).
 */
export const verifyTOTP = (secret, token, window = 1, timestampMs = Date.now()) => {
  if (!secret || !token) return false;
  const normalized = String(token).trim();
  if (!/^\d{6}$/.test(normalized)) return false;

  const tokenBuf = Buffer.from(normalized, 'utf8');
  for (let offset = -window; offset <= window; offset++) {
    const candidate = generateTOTP(secret, offset, timestampMs);
    const candidateBuf = Buffer.from(candidate, 'utf8');
    if (crypto.timingSafeEqual(tokenBuf, candidateBuf)) {
      return true;
    }
  }
  return false;
};

/**
 * Build an otpauth:// URI compatible with Google Authenticator, Authy, and 1Password.
 */
export const buildOtpAuthUri = (email, secret, issuer = 'SBCMP') => {
  const encodedIssuer = encodeURIComponent(issuer);
  const encodedLabel = encodeURIComponent(`${issuer}:${email}`);
  return `otpauth://totp/${encodedLabel}?secret=${secret}&issuer=${encodedIssuer}&algorithm=SHA1&digits=6&period=30`;
};

/**
 * Generate one-time backup recovery codes and their SHA-256 hashes.
 */
export const generateBackupCodes = (count = 6) => {
  const plainCodes = [];
  const hashedCodes = [];
  for (let i = 0; i < count; i++) {
    const raw = crypto.randomBytes(4).toString('hex').toUpperCase();
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4)}`;
    plainCodes.push(formatted);
    hashedCodes.push(hashBackupCode(formatted));
  }
  return { plainCodes, hashedCodes };
};

export const hashBackupCode = (code) => {
  return crypto.createHash('sha256').update(String(code).trim().toUpperCase()).digest('hex');
};
