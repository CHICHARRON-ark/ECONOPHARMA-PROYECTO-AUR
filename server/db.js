import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'econopharma',
  waitForConnections: true,
  connectionLimit: 10,
  namedPlaceholders: true,
  dateStrings: true,
  multipleStatements: false,
  charset: 'utf8mb4',
});

/**
 * Ejecuta SQL solo con placeholders nombrados (:param).
 * Nunca concatenes valores de usuario en el string SQL.
 */
export async function query(sql, params = {}) {
  if (typeof sql !== 'string' || !sql.trim()) {
    throw new Error('SQL inválido.');
  }

  // Nuestras consultas no usan ';'; bloquea multi-statement.
  if (sql.includes(';')) {
    throw new Error('SQL con múltiples sentencias no permitido.');
  }

  if (params != null && (typeof params !== 'object' || Array.isArray(params))) {
    throw new Error('Los parámetros SQL deben ser un objeto nombrado.');
  }

  const [rows] = await pool.execute(sql, params || {});
  return rows;
}

export async function getConnection() {
  return pool.getConnection();
}

export async function pingDb() {
  const conn = await pool.getConnection();
  try {
    await conn.ping();
  } finally {
    conn.release();
  }
}

export default pool;
