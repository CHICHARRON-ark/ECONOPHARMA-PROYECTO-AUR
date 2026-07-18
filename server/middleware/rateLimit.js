/**
 * Rate limiting en memoria (por proceso).
 * Protege contra fuerza bruta y abuso de la API.
 */

const buckets = new Map();

function now() {
  return Date.now();
}

function pruneExpired(map, ttlMs) {
  const t = now();
  for (const [key, entry] of map) {
    if (entry.resetAt <= t && (!entry.lockedUntil || entry.lockedUntil <= t)) {
      map.delete(key);
    }
  }
  // Evitar crecimiento indefinido
  if (map.size > 10_000) {
    const cutoff = t - ttlMs;
    for (const [key, entry] of map) {
      if ((entry.resetAt || 0) < cutoff) map.delete(key);
    }
  }
}

/**
 * Ventana fija: máximo `max` peticiones por `windowMs`.
 */
export function createRateLimiter({ windowMs, max, message, keyFn }) {
  return (req, res, next) => {
    pruneExpired(buckets, windowMs * 2);
    const key = `rl:${keyFn(req)}`;
    const t = now();
    let entry = buckets.get(key);

    if (!entry || entry.resetAt <= t) {
      entry = { count: 0, resetAt: t + windowMs };
      buckets.set(key, entry);
    }

    entry.count += 1;
    if (entry.count > max) {
      const remainingMs = Math.max(0, entry.resetAt - t);
      res.setHeader('Retry-After', String(Math.ceil(remainingMs / 1000)));
      return res.status(429).json({
        ok: false,
        error: message || 'Demasiadas solicitudes. Inténtalo más tarde.',
        locked: true,
        remainingMs,
      });
    }

    return next();
  };
}

/** Bloqueo por intentos fallidos de login (IP + usuario). */
export function getLoginLock(key) {
  const lockKey = `login:${key}`;
  const entry = buckets.get(lockKey) || { attempts: 0, lockedUntil: 0 };
  const t = now();
  if (entry.lockedUntil && entry.lockedUntil <= t) {
    buckets.delete(lockKey);
    return { attempts: 0, lockedUntil: 0 };
  }
  return { attempts: entry.attempts || 0, lockedUntil: entry.lockedUntil || 0 };
}

export function setLoginLock(key, lock) {
  buckets.set(`login:${key}`, {
    attempts: lock.attempts || 0,
    lockedUntil: lock.lockedUntil || 0,
    resetAt: (lock.lockedUntil || now()) + 5 * 60_000,
  });
}

export function clearLoginLock(key) {
  buckets.delete(`login:${key}`);
}

export function clientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  return (req.ip || req.socket?.remoteAddress || 'unknown').slice(0, 64);
}
