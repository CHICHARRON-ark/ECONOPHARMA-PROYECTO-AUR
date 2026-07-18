/**
 * Cabeceras de seguridad compartidas (Vite preview / referencia).
 * Netlify y Apache tienen copias equivalentes en netlify.toml y public/.htaccess.
 */

export const FRONTEND_SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy':
    'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'X-DNS-Prefetch-Control': 'off',
  'X-Permitted-Cross-Domain-Policies': 'none',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
};

export function frontendCsp(isDev = false) {
  const script = isDev
    ? "'self' 'unsafe-inline' 'unsafe-eval'"
    : "'self'";
  const style = isDev ? "'self' 'unsafe-inline'" : "'self'";
  const connect = [
    "'self'",
    'http://127.0.0.1:3001',
    'http://localhost:3001',
    'ws://127.0.0.1:5173',
    'ws://localhost:5173',
    'ws://127.0.0.1:4173',
    'ws://localhost:4173',
  ].join(' ');

  return [
    `default-src 'self'`,
    `base-uri 'self'`,
    `object-src 'none'`,
    `frame-ancestors 'none'`,
    `form-action 'self'`,
    `script-src ${script}`,
    `style-src ${style}`,
    `img-src 'self' data: blob: https:`,
    `font-src 'self' data:`,
    `connect-src ${connect}`,
    `frame-src 'self' https://www.google.com https://maps.google.com`,
    `worker-src 'self' blob:`,
    `manifest-src 'self'`,
  ].join('; ');
}
