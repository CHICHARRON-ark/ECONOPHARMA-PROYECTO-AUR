import { Router } from 'express';
import { query } from '../db.js';
import { verifyPassword } from '../security.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import {
  clearLoginLock,
  clientIp,
  createRateLimiter,
  getLoginLock,
  setLoginLock,
} from '../middleware/rateLimit.js';
import { guardLoginBody, requireJson, withMinDelay } from '../middleware/requestGuards.js';
import { AUTH_LIMITS, validateLoginInput } from '../validation.js';
import { SERVER_BOOT_ID } from '../boot.js';

const router = Router();

/** Dummy hash: fuerza el mismo coste de PBKDF2 aunque el usuario no exista. */
const DUMMY_HASH =
  'v2:00000000000000000000000000000000:0000000000000000000000000000000000000000000000000000000000000000';

const loginIpLimiter = createRateLimiter({
  windowMs: 15 * 60_000,
  max: 30,
  message: 'Demasiados intentos desde esta IP. Espera unos minutos.',
  keyFn: (req) => `login-ip:${clientIp(req)}`,
});

function publicUser(row) {
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    role: row.role,
  };
}

router.post(
  '/login',
  loginIpLimiter,
  requireJson,
  withMinDelay(400),
  guardLoginBody,
  async (req, res) => {
    try {
      const validation = validateLoginInput(req.body || {});
      if (!validation.ok) {
        return res.status(400).json({ ok: false, errors: validation.errors });
      }

      const lockKey = `${clientIp(req)}:${validation.values.username}`;
      const lock = getLoginLock(lockKey);
      const now = Date.now();

      if (lock.lockedUntil && lock.lockedUntil > now) {
        const remainingMs = lock.lockedUntil - now;
        return res.status(429).json({
          ok: false,
          error: `Demasiados intentos. Espera ${Math.ceil(remainingMs / 1000)}s e inténtalo de nuevo.`,
          locked: true,
          remainingMs,
        });
      }

      // Consulta parametrizada (:username) — no concatena input del usuario.
      const rows = await query(
        'SELECT id, name, username, password_hash, role FROM users WHERE username = :username LIMIT 1',
        { username: validation.values.username },
      );
      const user = rows[0];

      const passwordOk = await verifyPassword(
        validation.values.password,
        user?.password_hash || DUMMY_HASH,
      );

      if (!user || !passwordOk) {
        const attempts = (lock.attempts || 0) + 1;
        const next = { attempts, lockedUntil: 0 };

        if (attempts >= AUTH_LIMITS.maxAttempts) {
          next.lockedUntil = Date.now() + AUTH_LIMITS.lockMs;
          next.attempts = 0;
          setLoginLock(lockKey, next);
          return res.status(429).json({
            ok: false,
            error: `Cuenta bloqueada temporalmente por seguridad (${AUTH_LIMITS.lockMs / 1000}s).`,
            locked: true,
            remainingMs: AUTH_LIMITS.lockMs,
          });
        }

        setLoginLock(lockKey, next);
        const left = AUTH_LIMITS.maxAttempts - attempts;
        // Mensaje genérico: no revela si falló el usuario o la contraseña.
        return res.status(401).json({
          ok: false,
          error: `Usuario o contraseña incorrectos. Te quedan ${left} intento${left === 1 ? '' : 's'}.`,
          attemptsLeft: left,
        });
      }

      clearLoginLock(lockKey);
      const token = signToken(user);
      return res.json({
        ok: true,
        token,
        bootId: SERVER_BOOT_ID,
        user: publicUser(user),
      });
    } catch (err) {
      console.error('[auth/login]', err);
      return res.status(500).json({ ok: false, error: 'Error al iniciar sesión.' });
    }
  },
);

router.get('/me', requireAuth, async (req, res) => {
  try {
    const rows = await query(
      'SELECT id, name, username, role FROM users WHERE id = :id LIMIT 1',
      { id: req.user.id },
    );
    if (!rows.length) {
      return res.status(401).json({ ok: false, error: 'Usuario no encontrado.' });
    }
    return res.json({
      ok: true,
      bootId: SERVER_BOOT_ID,
      user: publicUser(rows[0]),
    });
  } catch (err) {
    console.error('[auth/me]', err);
    return res.status(500).json({ ok: false, error: 'Error al verificar sesión.' });
  }
});

router.post('/logout', requireAuth, (_req, res) => {
  return res.json({ ok: true });
});

export default router;
