const PBKDF2_ITERATIONS = 100_000;
const HASH_PREFIX = 'v2';

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

async function deriveKey(password, salt) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );

  return bits;
}

/** Hash seguro con sal aleatoria: v2:salt:hash */
export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await deriveKey(password, salt);
  return `${HASH_PREFIX}:${toHex(salt)}:${toHex(hash)}`;
}

/** Compara contraseña con hash almacenado (tiempo constante aproximado). */
export async function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== HASH_PREFIX) return false;

  const [, saltHex, hashHex] = parts;
  if (saltHex.length !== 32 || hashHex.length !== 64) return false;

  try {
    const salt = fromHex(saltHex);
    const expected = fromHex(hashHex);
    const actual = new Uint8Array(await deriveKey(password, salt));

    if (actual.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < actual.length; i += 1) {
      diff |= actual[i] ^ expected[i];
    }
    return diff === 0;
  } catch {
    return false;
  }
}

/** Elimina caracteres de control y recorta espacios extremos. */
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

/** Capa defensiva frente a payloads de inyección en campos de texto cortos. */
const INJECTION_PATTERN =
  /('|--|\/\*|\*\/|;|\bunion\b|\bselect\b|\binsert\b|\bupdate\b|\bdelete\b|\bdrop\b|\bexec\b|<script|javascript:|onerror\s*=|\.\.\/)/i;

export function looksLikeInjection(value) {
  if (typeof value !== 'string') return false;
  if (value.length > 256) return true;
  return INJECTION_PATTERN.test(value);
}
