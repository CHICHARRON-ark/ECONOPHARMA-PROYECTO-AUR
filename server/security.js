import crypto from 'crypto';
import { promisify } from 'util';

const pbkdf2 = promisify(crypto.pbkdf2);
const PBKDF2_ITERATIONS = 100_000;
const HASH_PREFIX = 'v2';

function toHex(buffer) {
  return Buffer.from(buffer).toString('hex');
}

function fromHex(hex) {
  return Buffer.from(hex, 'hex');
}

/** Hash compatible con el frontend: v2:salt:hash */
export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = await pbkdf2(password, salt, PBKDF2_ITERATIONS, 32, 'sha256');
  return `${HASH_PREFIX}:${toHex(salt)}:${toHex(hash)}`;
}

export async function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== HASH_PREFIX) return false;

  const [, saltHex, hashHex] = parts;
  if (saltHex.length !== 32 || hashHex.length !== 64) return false;

  try {
    const salt = fromHex(saltHex);
    const expected = fromHex(hashHex);
    const actual = await pbkdf2(password, salt, PBKDF2_ITERATIONS, 32, 'sha256');
    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function sanitizeText(value, maxLength) {
  if (typeof value !== 'string') return '';
  const cleaned = [...value]
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join('')
    .trim();
  return maxLength ? cleaned.slice(0, maxLength) : cleaned;
}

/**
 * Detección defensiva de patrones típicos de SQLi / XSS / path traversal.
 * No sustituye consultas parametrizadas; es una capa extra en el login.
 */
const INJECTION_PATTERN =
  /('|--|\/\*|\*\/|;|\bunion\b|\bselect\b|\binsert\b|\bupdate\b|\bdelete\b|\bdrop\b|\bexec\b|\bor\b\s+\d|\band\b\s+\d|<script|javascript:|onerror\s*=|\.\.\/|\\x[0-9a-f]{2})/i;

export function looksLikeInjection(value) {
  if (typeof value !== 'string') return false;
  if (value.length > 256) return true;
  return INJECTION_PATTERN.test(value);
}
