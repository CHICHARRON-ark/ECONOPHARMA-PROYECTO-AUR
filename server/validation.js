import { looksLikeInjection, sanitizeText } from './security.js';

export const AUTH_LIMITS = {
  usernameMin: 3,
  usernameMax: 40,
  passwordMin: 6,
  passwordMax: 64,
  maxAttempts: 5,
  lockMs: 90_000,
};

export const PRODUCT_LIMITS = {
  nameMin: 2,
  nameMax: 120,
  stockMax: 9999,
  imageMaxBytes: 350_000,
};

export const CATEGORY_LIMITS = {
  nameMin: 2,
  nameMax: 40,
};

export const FRACTION_OPTIONS = ['4', '5', '6'];
export const GENERICO_CATEGORY_ID = 'generico';

export function categoryUsesFraction(categoryId) {
  return categoryId === GENERICO_CATEGORY_ID;
}

function isValidUsername(username) {
  return /^[a-z0-9._-]{3,40}$/.test(username);
}

function isValidIsoDate(value) {
  if (!value || typeof value !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00`);
  return !Number.isNaN(d.getTime());
}

function todayIsoDate() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function validateLoginInput({ username, password }) {
  const errors = {};
  const cleanUsername = sanitizeText(username, AUTH_LIMITS.usernameMax).toLowerCase();
  const cleanPassword =
    typeof password === 'string' ? password.slice(0, AUTH_LIMITS.passwordMax) : '';

  if (!cleanUsername) {
    errors.username = 'El usuario es obligatorio.';
  } else if (cleanUsername.length < AUTH_LIMITS.usernameMin) {
    errors.username = `Mínimo ${AUTH_LIMITS.usernameMin} caracteres.`;
  } else if (!isValidUsername(cleanUsername)) {
    errors.username = 'Usa solo letras, números, punto, guion o guion bajo.';
  } else if (looksLikeInjection(cleanUsername)) {
    errors.username = 'Usuario no válido.';
  }

  if (!cleanPassword) {
    errors.password = 'La contraseña es obligatoria.';
  } else if (cleanPassword.length < AUTH_LIMITS.passwordMin) {
    errors.password = `Mínimo ${AUTH_LIMITS.passwordMin} caracteres.`;
  } else if (cleanPassword.length > AUTH_LIMITS.passwordMax) {
    errors.password = `Máximo ${AUTH_LIMITS.passwordMax} caracteres.`;
  } else if (/\s/.test(cleanPassword)) {
    errors.password = 'La contraseña no debe contener espacios.';
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    values: { username: cleanUsername, password: cleanPassword },
  };
}

export function validateProductInput(data) {
  const errors = {};
  const name = sanitizeText(data.name, PRODUCT_LIMITS.nameMax);
  const categoryId = typeof data.categoryId === 'string' ? data.categoryId.trim() : '';
  const needsFraction = categoryUsesFraction(categoryId);
  const fraccion = needsFraction ? sanitizeText(data.fraccion, 1) : '';
  const expiryDate = typeof data.expiryDate === 'string' ? data.expiryDate.trim() : '';
  const image = typeof data.image === 'string' ? data.image : '';
  const stockRaw = data.stock;
  const stockNum = typeof stockRaw === 'number' ? stockRaw : Number(stockRaw);
  const today = todayIsoDate();

  if (!name || name.length < PRODUCT_LIMITS.nameMin) {
    errors.name = `El nombre debe tener al menos ${PRODUCT_LIMITS.nameMin} caracteres.`;
  }

  if (needsFraction) {
    if (!fraccion) {
      errors.fraccion = 'Selecciona una fracción (4, 5 o 6).';
    } else if (!FRACTION_OPTIONS.includes(fraccion)) {
      errors.fraccion = 'Fracción no válida. Solo 4, 5 o 6.';
    }
  }

  if (!expiryDate) {
    errors.expiryDate = 'La fecha de caducidad es obligatoria.';
  } else if (!isValidIsoDate(expiryDate)) {
    errors.expiryDate = 'Fecha de caducidad inválida.';
  } else if (expiryDate < today) {
    errors.expiryDate = 'No se permiten fechas pasadas.';
  }

  if (!categoryId) {
    errors.categoryId = 'Selecciona un apartado.';
  }

  if (image && image.length > PRODUCT_LIMITS.imageMaxBytes) {
    errors.image = 'La imagen es demasiado grande. Usa una más ligera.';
  }

  if (stockRaw === '' || stockRaw == null) {
    errors.stock = 'Indica la cantidad en stock (0 = agotado).';
  } else if (!Number.isFinite(stockNum) || stockNum < 0 || !Number.isInteger(stockNum)) {
    errors.stock = 'El stock debe ser un número entero (0 o más).';
  } else if (stockNum > PRODUCT_LIMITS.stockMax) {
    errors.stock = `Máximo ${PRODUCT_LIMITS.stockMax} unidades.`;
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    values: {
      name,
      fraccion: needsFraction ? fraccion : '',
      expiryDate,
      categoryId,
      image,
      stock: Number.isFinite(stockNum) ? Math.max(0, Math.floor(stockNum)) : 0,
    },
  };
}

export function validateStock(stockValue) {
  const stockNum = typeof stockValue === 'number' ? stockValue : Number(stockValue);
  if (!Number.isFinite(stockNum) || stockNum < 0 || !Number.isInteger(stockNum)) {
    return { ok: false, error: 'El stock debe ser un número entero (0 o más).' };
  }
  if (stockNum > PRODUCT_LIMITS.stockMax) {
    return { ok: false, error: `Máximo ${PRODUCT_LIMITS.stockMax} unidades.` };
  }
  return { ok: true, stock: Math.max(0, Math.floor(stockNum)) };
}

export function validateCategoryName(name) {
  const cleanName = sanitizeText(name, CATEGORY_LIMITS.nameMax);
  const errors = {};
  if (!cleanName || cleanName.length < CATEGORY_LIMITS.nameMin) {
    errors.name = `El nombre debe tener al menos ${CATEGORY_LIMITS.nameMin} caracteres.`;
  }
  return {
    ok: Object.keys(errors).length === 0,
    errors,
    values: { name: cleanName },
  };
}

export function slugify(value) {
  return sanitizeText(value, CATEGORY_LIMITS.nameMax)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

export function mapCategoryRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    system: Boolean(row.is_system ?? row.system),
    virtual: Boolean(row.is_virtual ?? row.virtual),
    icon: row.icon,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
  };
}

export function mapProductRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    categoryId: row.category_id,
    fraccion: row.fraccion || '',
    expiryDate: row.expiry_date,
    stock: Number(row.stock) || 0,
    image: row.image || '',
    suspended: Boolean(row.suspended),
    suspendedAt: row.suspended_at
      ? row.suspended_at instanceof Date
        ? row.suspended_at.toISOString()
        : row.suspended_at
      : null,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at,
  };
}

export function sortCategories(categories) {
  const order = ['generico', 'patente', 'mostrador'];
  const systemIds = new Set([...order, 'todo']);
  return [
    categories.find((c) => c.id === 'todo'),
    ...order.map((id) => categories.find((c) => c.id === id)).filter(Boolean),
    ...categories.filter((c) => !systemIds.has(c.id)),
  ].filter(Boolean);
}
