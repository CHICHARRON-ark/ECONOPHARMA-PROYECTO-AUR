import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { SERVER_BOOT_ID } from '../boot.js';

const JWT_ISSUER = 'econopharma-api';
const JWT_AUDIENCE = 'econopharma-web';

function resolveJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= 32 && secret !== 'cambia-este-secreto-largo-y-aleatorio') {
    return secret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET debe configurarse (mín. 32 caracteres) en producción.');
  }
  // Solo desarrollo: secreto estable por proceso para no invalidar tokens al hot-reload
  if (!globalThis.__econopharmaDevJwt) {
    globalThis.__econopharmaDevJwt = crypto.randomBytes(48).toString('hex');
    console.warn(
      '[auth] JWT_SECRET débil o ausente. Usa un secreto fuerte en server/.env (≥32 caracteres).',
    );
  }
  return globalThis.__econopharmaDevJwt;
}

const JWT_SECRET = resolveJwtSecret();

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const parts = header.split(' ');
  const scheme = parts[0];
  const token = parts[1];

  if (scheme !== 'Bearer' || !token || parts.length !== 2) {
    return res.status(401).json({ ok: false, error: 'No autorizado.' });
  }

  if (token.length > 2048) {
    return res.status(401).json({ ok: false, error: 'Sesión inválida.' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });

    if (payload.bootId !== SERVER_BOOT_ID) {
      return res.status(401).json({
        ok: false,
        error: 'Sesión invalidada: el servidor se reinició. Inicia sesión de nuevo.',
        serverRestarted: true,
      });
    }

    if (!payload.sub || !payload.username) {
      return res.status(401).json({ ok: false, error: 'Sesión inválida.' });
    }

    req.user = {
      id: String(payload.sub).slice(0, 64),
      username: String(payload.username).slice(0, 40),
      name: String(payload.name || '').slice(0, 80),
      role: String(payload.role || 'staff').slice(0, 32),
    };
    return next();
  } catch {
    return res.status(401).json({ ok: false, error: 'Sesión inválida o expirada.' });
  }
}

export function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      bootId: SERVER_BOOT_ID,
    },
    JWT_SECRET,
    {
      algorithm: 'HS256',
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      // Sin exp corta: la sesión dura mientras el API no se reinicie (bootId).
    },
  );
}
