import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { pingDb } from './db.js';
import { seedDatabase } from './seed.js';
import { SERVER_BOOT_ID } from './boot.js';
import { clientIp, createRateLimiter } from './middleware/rateLimit.js';
import {
  API_CSP,
  apiResponseHardening,
  blockPathTraversal,
  SECURITY_HEADERS,
} from './middleware/httpSecurity.js';
import authRoutes from './routes/auth.js';
import inventoryRoutes from './routes/inventory.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = Number(process.env.PORT || 3001);
const isProd = process.env.NODE_ENV === 'production';
const enableHsts = process.env.ENABLE_HSTS === 'true' || isProd;

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(blockPathTraversal);
app.use(apiResponseHardening);

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginOpenerPolicy: { policy: 'same-origin' },
    referrerPolicy: { policy: 'no-referrer' },
    frameguard: { action: 'deny' },
    noSniff: true,
    xssFilter: false,
    hsts: enableHsts
      ? {
          maxAge: 31_536_000,
          includeSubDomains: true,
          preload: true,
        }
      : false,
    permittedCrossDomainPolicies: { permittedPolicies: 'none' },
  }),
);

app.use((_req, res, next) => {
  res.setHeader('Content-Security-Policy', API_CSP);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    if (!res.getHeader(key)) res.setHeader(key, value);
  }
  res.setHeader('Server', 'Econopharma');
  next();
});

const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Sin Origin (same-origin / herramientas locales): OK.
      // Con Origin: solo lista blanca (evita CORS abierto / reflejado).
      if (!origin) return callback(null, false);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('Origen no permitido por CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: [],
    maxAge: 600,
    optionsSuccessStatus: 204,
  }),
);

app.use(
  createRateLimiter({
    windowMs: 60_000,
    max: 120,
    message: 'Demasiadas peticiones. Espera un momento.',
    keyFn: (req) => `api:${clientIp(req)}`,
  }),
);

app.use(express.json({ limit: '2mb', strict: true }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'econopharma-api', bootId: SERVER_BOOT_ID });
});

app.use('/api/auth', authRoutes);
app.use('/api', inventoryRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({ ok: false, error: 'Recurso no encontrado.' });
});

app.use((err, _req, res, _next) => {
  if (err?.message === 'Origen no permitido por CORS') {
    return res.status(403).json({ ok: false, error: 'Origen no permitido.' });
  }
  console.error('[api]', err);
  return res.status(500).json({ ok: false, error: 'Error interno del servidor.' });
});

async function start() {
  try {
    await pingDb();
    await seedDatabase();
    app.listen(PORT, () => {
      console.log(`API Econopharma en http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('No se pudo iniciar la API. Revisa MySQL y server/.env');
    console.error(err.message || err);
    process.exit(1);
  }
}

start();
