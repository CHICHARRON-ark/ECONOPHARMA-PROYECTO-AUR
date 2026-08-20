# Desplegar Econopharma en VPS — ahora mismo

Proyecto completo: **frontend + API Express + MySQL**.

Repositorio: https://github.com/CHICHARRON-ark/ECONOPHARMA-PROYECTO-AUR

---

## Opción A — Un solo comando (recomendado)

### 1. Conéctate al VPS por SSH

```bash
ssh tu_usuario@IP_DE_TU_VPS
```

### 2. Ejecuta (sin dominio, solo IP — funciona ya)

```bash
export DB_PASS='EligeUnaContraseñaSegura123'
git clone https://github.com/CHICHARRON-ark/ECONOPHARMA-PROYECTO-AUR.git /tmp/econopharma-setup
cd /tmp/econopharma-setup
bash deploy/vps/install-once.sh
```

Abre en el navegador: `http://IP_DE_TU_VPS/#/`

Login inventario: `econopharma` / `ume1977`

### 3. Con tu dominio (cuando el DNS ya apunte al VPS)

Antes de ejecutar el script:

```bash
export DOMAIN='tudominio.com'
export DB_PASS='EligeUnaContraseñaSegura123'
```

Luego el mismo `install-once.sh`. Después:

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d tudominio.com -d www.tudominio.com
```

Edita `server/.env` y cambia `CORS_ORIGINS` a `https://tudominio.com,https://www.tudominio.com`, luego:

```bash
pm2 restart econopharma-api
```

---

## Opción B — Desde tu PC (Windows)

PowerShell en la carpeta del proyecto:

```powershell
ssh tu_usuario@IP_DE_TU_VPS "export DB_PASS='TuPassword'; bash -s" < deploy/vps/install-once.sh
```

(O conecta por SSH y pega los comandos de la Opción A.)

---

## Actualizar después de cambios en GitHub

En el VPS:

```bash
cd /var/www/econopharma
bash deploy/vps/update.sh
```

---

## Comprobar que todo funciona

```bash
curl http://127.0.0.1:3001/api/health
pm2 status
sudo nginx -t
```

---

## DNS (dominio)

En tu proveedor de dominio:

| Tipo | Nombre | Valor        |
|------|--------|--------------|
| A    | @      | IP del VPS   |
| A    | www    | IP del VPS   |

Espera 5–30 minutos y luego corre Certbot.

---

## Notas

- MySQL y la API **no** se exponen a internet (solo NGINX en 80/443).
- `server/.env` vive solo en el VPS, nunca en GitHub.
- Si algo falla: `pm2 logs econopharma-api`
