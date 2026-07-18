import { query } from './db.js';
import { hashPassword } from './security.js';

const DEFAULT_CATEGORIES = [
  {
    id: 'todo',
    name: 'Todo',
    slug: 'todo',
    is_system: 1,
    is_virtual: 1,
    icon: 'all',
  },
  {
    id: 'generico',
    name: 'Genérico',
    slug: 'generico',
    is_system: 1,
    is_virtual: 0,
    icon: 'generic',
  },
  {
    id: 'patente',
    name: 'Patente',
    slug: 'patente',
    is_system: 1,
    is_virtual: 0,
    icon: 'patent',
  },
  {
    id: 'mostrador',
    name: 'Mostrador',
    slug: 'mostrador',
    is_system: 1,
    is_virtual: 0,
    icon: 'counter',
  },
];

export async function seedDatabase() {
  const users = await query('SELECT id FROM users LIMIT 1');
  if (!users.length) {
    const passwordHash = await hashPassword('ume1977');
    await query(
      `INSERT INTO users (id, name, username, password_hash, role)
       VALUES (:id, :name, :username, :passwordHash, :role)`,
      {
        id: 'admin-econopharma',
        name: 'Administrador',
        username: 'econopharma',
        passwordHash,
        role: 'admin',
      },
    );
    console.log('[seed] Usuario admin creado: econopharma / ume1977');
  }

  for (const cat of DEFAULT_CATEGORIES) {
    await query(
      `INSERT INTO categories (id, name, slug, is_system, is_virtual, icon)
       VALUES (:id, :name, :slug, :is_system, :is_virtual, :icon)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         slug = VALUES(slug),
         is_system = VALUES(is_system),
         is_virtual = VALUES(is_virtual),
         icon = VALUES(icon)`,
      cat,
    );
  }
}
