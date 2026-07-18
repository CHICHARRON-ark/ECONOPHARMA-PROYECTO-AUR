# Farmacia Econopharma — Unidad Médica

Sitio web de **Farmacia Econopharma** (unidad médica y farmacia de genéricos), desarrollado con **React + Vite + JavaScript**. Incluye un panel de inventario con login, respaldado por una **API Express + MySQL** que corre en local.

## Requisitos

- Node.js 20+
- MySQL Server (solo para el inventario/login)

## Ejecutar en local

### 1. Base de datos (MySQL)

1. Instala y arranca **MySQL Server**.
2. Crea la base de datos (una sola vez):

```bash
mysql -u root -p < server/sql/schema.sql
```

(También puedes abrir `server/sql/schema.sql` en MySQL Workbench y ejecutarlo.)

3. Configura la API:

```bash
copy server\.env.example server\.env
```

Edita `server/.env` con tu usuario y contraseña de MySQL. **Este archivo no se sube a GitHub.**

4. Instala dependencias del servidor:

```bash
npm run server:install
```

### 2. Frontend + API

En **dos terminales**:

```bash
npm run server
```

```bash
npm install
npm run dev
```

Abre `http://localhost:5173/#/` en el navegador.

**Login inventario:** usuario `econopharma` / contraseña `ume1977` (usuario inicial creado automáticamente).

Los datos (usuarios, categorías, medicamentos) se guardan en MySQL, base `econopharma`:

```sql
USE econopharma;
SELECT * FROM products;
SELECT * FROM categories;
SELECT id, username, name, role FROM users;
```

## Scripts

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Frontend Vite (`localhost:5173`) |
| `npm run server` | API Express + MySQL (`localhost:3001`) |
| `npm run server:dev` | API con recarga al cambiar archivos |
| `npm run server:install` | Instala dependencias de `server/` |
| `npm run build` | Compila el frontend para producción en `dist/` |
| `npm run preview` | Previsualiza el build localmente |
| `npm run lint` | Revisa el código con ESLint |

## Estructura del proyecto

```
src/                 # Frontend React
├── pages/           # Páginas (Inicio, Servicios, FAQ, Login, Inventario…)
├── components/      # Layout, auth, inventario, UI
├── context/         # AuthContext, InventoryContext
├── services/        # apiClient, authService, inventoryService
└── utils/           # Sanitización y seguridad

server/              # API Express + MySQL
├── routes/          # /api/auth, /api (inventario)
├── middleware/      # Seguridad HTTP, rate limit, auth JWT
├── sql/schema.sql   # Tablas users, categories, products
└── .env.example     # Plantilla de conexión MySQL (copiar a .env)

public/              # Estáticos (404, favicon)
docs/                # Documentación
```

## Seguridad

- Contraseñas con hash en la base de datos
- Sesión con token JWT (expira; se invalida si el servidor se reinicia)
- Bloqueo temporal tras varios intentos de login fallidos
- Cabeceras de seguridad HTTP (Helmet + CSP)
- Rate limiting y CORS con lista blanca en la API
- Consultas SQL solo con parámetros nombrados (sin concatenación)

## Notas

- El frontend usa **HashRouter** (rutas tipo `/#/servicios`).
- `server/.env` y `node_modules` están excluidos por `.gitignore`; cada quien crea su `.env` a partir de `server/.env.example`.

## Licencia

Proyecto académico — Farmacia Econopharma.
