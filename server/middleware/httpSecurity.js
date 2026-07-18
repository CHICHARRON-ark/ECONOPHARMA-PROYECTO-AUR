/**
 * Cabeceras HTTP de seguridad (OWASP / ZAP).
 */

export const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy':
    'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'cross-origin',
  'X-DNS-Prefetch-Control': 'off',
  'X-Permitted-Cross-Domain-Policies': 'none',
};

/** CSP para la API (solo JSON; no carga scripts). */
export const API_CSP =
  "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

/**
 * CSP para el frontend SPA (producción / preview).
 * Sin unsafe-eval. Sin wildcards *.
 */
export function buildFrontendCsp({ isDev = false } = {}) {
  const connect = [
    "'self'",
    'http://127.0.0.1:3001',
    'http://localhost:3001',
    'ws://127.0.0.1:5173',
    'ws://localhost:5173',
    'ws://127.0.0.1:4173',
    'ws://localhost:4173',
  ];

  const script = isDev
    ? ["'self'", "'unsafe-inline'", "'unsafe-eval'"] // Vite HMR
    : ["'self'"];

  const style = isDev ? ["'self'", "'unsafe-inline'"] : ["'self'"];

  return [
    `default-src 'self'`,
    `base-uri 'self'`,
    `object-src 'none'`,
    `frame-ancestors 'none'`,
    `form-action 'self'`,
    `script-src ${script.join(' ')}`,
    `style-src ${style.join(' ')}`,
    `img-src 'self' data: blob: https:`,
    `font-src 'self' data:`,
    `connect-src ${connect.join(' ')}`,
    `frame-src 'self' https://www.google.com https://maps.google.com https://www.google.com/maps`,
    `worker-src 'self' blob:`,
    `manifest-src 'self'`,
    `upgrade-insecure-requests`,
  ].join('; ');
}

/** Rechaza rutas con path traversal / null bytes. */
export function blockPathTraversal(req, res, next) {
  const rawUrl = req.originalUrl || req.url || '';
  let decoded = rawUrl;
  try {
    decoded = decodeURIComponent(rawUrl);
  } catch {
    return res.status(400).json({ ok: false, error: 'URL inválida.' });
  }

  const dangerous =
    rawUrl.includes('..') ||
    decoded.includes('..') ||
    rawUrl.includes('\\') ||
    decoded.includes('\\') ||
    rawUrl.includes('\0') ||
    decoded.includes('\0') ||
    /%2e(%2e|\.)/i.test(rawUrl) ||
    /%00/i.test(rawUrl) ||
    /%5c/i.test(rawUrl);

  if (dangerous) {
    return res.status(400).json({ ok: false, error: 'Solicitud rechazada.' });
  }
  return next();
}

/** Aplica cabeceras anti-caché y de seguridad a respuestas de la API. */
export function apiResponseHardening(_req, res, next) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('Content-Security-Policy', API_CSP);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    res.setHeader(key, value);
  }
  // Evita filtrar software del servidor
  res.removeHeader('X-Powered-By');
  res.setHeader('Server', 'Econopharma');
  return next();
}
