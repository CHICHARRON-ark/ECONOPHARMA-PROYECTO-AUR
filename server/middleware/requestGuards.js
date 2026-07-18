import { looksLikeInjection } from '../security.js';

/** Solo acepta JSON en rutas sensibles (login, mutaciones). */
export function requireJson(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return next();
  }

  const type = String(req.headers['content-type'] || '').toLowerCase();
  if (!type.includes('application/json')) {
    return res.status(415).json({
      ok: false,
      error: 'Content-Type debe ser application/json.',
    });
  }
  return next();
}

/**
 * Limita el cuerpo del login a username/password y rechaza inyecciones obvias.
 */
export function guardLoginBody(req, res, next) {
  const body = req.body;
  if (body == null || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ ok: false, error: 'Cuerpo de solicitud inválido.' });
  }

  const allowed = new Set(['username', 'password']);
  const keys = Object.keys(body);
  if (keys.length === 0) {
    return res.status(400).json({ ok: false, error: 'Faltan credenciales.' });
  }
  if (keys.some((k) => !allowed.has(k))) {
    return res.status(400).json({ ok: false, error: 'Campos no permitidos en el login.' });
  }

  for (const key of keys) {
    if (typeof body[key] !== 'string') {
      return res.status(400).json({ ok: false, error: 'Credenciales inválidas.' });
    }
  }

  // Solo el usuario se revisa con patrones; la contraseña va hasheada y
  // nunca se concatena en SQL (consultas parametrizadas).
  if (looksLikeInjection(body.username)) {
    return res.status(400).json({
      ok: false,
      error: 'Entrada rechazada por seguridad.',
    });
  }

  return next();
}

/** Tiempo mínimo de respuesta en login (mitiga timing attacks / enumeración rápida). */
export function withMinDelay(ms) {
  return async (req, res, next) => {
    const started = Date.now();
    const originalJson = res.json.bind(res);
    res.json = (payload) => {
      const elapsed = Date.now() - started;
      const wait = Math.max(0, ms - elapsed);
      if (wait === 0) return originalJson(payload);
      return new Promise((resolve) => {
        setTimeout(() => resolve(originalJson(payload)), wait);
      });
    };
    return next();
  };
}
