# API Econopharma (Express + MySQL)

## Requisitos

1. MySQL Server instalado y en ejecución.
2. Crear la base de datos (una vez):

```bash
mysql -u root -p < sql/schema.sql
```

O desde MySQL Workbench: abrir y ejecutar `sql/schema.sql`.

3. Configurar variables de entorno:

```bash
copy .env.example .env
```

Edita `server/.env` con tu usuario y contraseña de MySQL.

4. Instalar dependencias y arrancar:

```bash
npm install
npm start
```

La API queda en `http://localhost:3001`.

Al primer arranque se crea el usuario `econopharma` / `ume1977` y las categorías base.
