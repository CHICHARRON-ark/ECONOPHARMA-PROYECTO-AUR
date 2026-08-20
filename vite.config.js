import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { FRONTEND_SECURITY_HEADERS, frontendCsp } from './security-headers.mjs';

function securityHeadersPlugin() {
  return {
    name: 'econopharma-security-headers',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url || '';
        // Bloqueo básico de path traversal en el servidor de desarrollo
        if (url.includes('..') || /%2e%2e/i.test(url) || url.includes('\\') || /%00/i.test(url)) {
          res.statusCode = 400;
          res.end('Bad Request');
          return;
        }
        for (const [key, value] of Object.entries(FRONTEND_SECURITY_HEADERS)) {
          // HSTS en HTTP local puede molestar; solo en preview/prod vía Netlify
          if (key === 'Strict-Transport-Security') continue;
          res.setHeader(key, value);
        }
        // CSP relajado solo en dev (Vite HMR necesita eval)
        res.setHeader('Content-Security-Policy', frontendCsp(true));
        res.setHeader('Server', 'Econopharma');
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url || '';
        if (url.includes('..') || /%2e%2e/i.test(url) || url.includes('\\') || /%00/i.test(url)) {
          res.statusCode = 400;
          res.end('Bad Request');
          return;
        }
        for (const [key, value] of Object.entries(FRONTEND_SECURITY_HEADERS)) {
          if (key === 'Strict-Transport-Security') continue;
          res.setHeader(key, value);
        }
        res.setHeader('Content-Security-Policy', frontendCsp(false));
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Server', 'Econopharma');
        next();
      });
    },
  };
}

export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react(), securityHeadersPlugin()],
  server: {
    headers: {
      ...Object.fromEntries(
        Object.entries(FRONTEND_SECURITY_HEADERS).filter(
          ([k]) => k !== 'Strict-Transport-Security',
        ),
      ),
    },
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  preview: {
    headers: {
      ...Object.fromEntries(
        Object.entries(FRONTEND_SECURITY_HEADERS).filter(
          ([k]) => k !== 'Strict-Transport-Security',
        ),
      ),
      'Content-Security-Policy': frontendCsp(false),
      'Cache-Control': 'no-store',
    },
  },
  build: {
    sourcemap: false,
  },
});
