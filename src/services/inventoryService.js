import { sanitizeText } from '../utils/security';
import { apiRequest } from './apiClient';

export const CATEGORY_LIMITS = {
  nameMin: 2,
  nameMax: 40,
};

export const PRODUCT_LIMITS = {
  nameMin: 2,
  nameMax: 120,
  stockMax: 9999,
  stockDigits: 4,
  imageMaxBytes: 350_000,
};

/** Fracciones solo para Genérico. */
export const FRACTION_OPTIONS = ['4', '5', '6'];
export const GENERICO_CATEGORY_ID = 'generico';

export const PRODUCT_SORTS = [
  { id: 'expiry', label: 'Caducidad' },
  { id: 'name', label: 'Nombre (A-Z)' },
  { id: 'date', label: 'Fecha de registro' },
];

/** Categorías base (referencia UI; la fuente de verdad es MySQL). */
export const DEFAULT_CATEGORIES = [
  {
    id: 'todo',
    name: 'Todo',
    slug: 'todo',
    system: true,
    virtual: true,
    icon: 'all',
  },
  {
    id: 'generico',
    name: 'Genérico',
    slug: 'generico',
    system: true,
    virtual: false,
    icon: 'generic',
  },
  {
    id: 'patente',
    name: 'Patente',
    slug: 'patente',
    system: true,
    virtual: false,
    icon: 'patent',
  },
  {
    id: 'mostrador',
    name: 'Mostrador',
    slug: 'mostrador',
    system: true,
    virtual: false,
    icon: 'counter',
  },
];

export async function initInventoryDb() {
  const [catsResult, prodsResult] = await Promise.all([
    apiRequest('/categories'),
    apiRequest('/products'),
  ]);

  if (!catsResult.ok) {
    throw new Error(catsResult.error || 'No se pudieron cargar los apartados.');
  }
  if (!prodsResult.ok) {
    throw new Error(prodsResult.error || 'No se pudieron cargar los medicamentos.');
  }

  return {
    categories: catsResult.categories || [],
    products: prodsResult.products || [],
  };
}

export async function getCategories() {
  const result = await apiRequest('/categories');
  if (!result.ok) throw new Error(result.error || 'Error al cargar apartados.');
  return result.categories || [];
}

export async function getProducts() {
  const result = await apiRequest('/products');
  if (!result.ok) throw new Error(result.error || 'Error al cargar medicamentos.');
  return result.products || [];
}

export function countProductsByCategory(products, category) {
  if (!category) return 0;
  const active = products.filter((p) => !isSuspended(p));
  if (category.virtual || category.id === 'todo') return active.length;
  return active.filter((p) => p.categoryId === category.id).length;
}

export async function addCategory(name) {
  return apiRequest('/categories', { method: 'POST', body: { name } });
}

export function findCategoryById(categories, id) {
  return categories.find((c) => c.id === id || c.slug === id) || null;
}

function isValidIsoDate(value) {
  if (!value || typeof value !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00`);
  return !Number.isNaN(d.getTime());
}

/** Fecha de hoy en YYYY-MM-DD (local). */
export function todayIsoDate() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function categoryUsesFraction(categoryId) {
  return categoryId === GENERICO_CATEGORY_ID;
}

/**
 * Opciones unificadas de pertenencia (p. ej. en Todo):
 * - Fracción 4/5/6 → categoryId=generico + fraccion
 * - Mostrador / Patente / customs → solo categoryId
 */
export function getPlacementOptions(categories = []) {
  const fractionOptions = FRACTION_OPTIONS.map((frac) => ({
    id: `fraccion:${frac}`,
    label: `Fracción ${frac}`,
    group: 'Genérico',
    categoryId: GENERICO_CATEGORY_ID,
    fraccion: frac,
  }));

  const categoryOptions = (categories || [])
    .filter((c) => !c.virtual && c.id !== 'todo' && c.id !== GENERICO_CATEGORY_ID)
    .map((c) => ({
      id: `category:${c.id}`,
      label: c.name,
      group: 'Apartados',
      categoryId: c.id,
      fraccion: '',
    }));

  return [...fractionOptions, ...categoryOptions];
}

export function resolvePlacementId(categoryId, fraccion) {
  if (categoryId === GENERICO_CATEGORY_ID) {
    const frac = String(fraccion || '');
    if (FRACTION_OPTIONS.includes(frac)) return `fraccion:${frac}`;
    return `fraccion:${FRACTION_OPTIONS[0]}`;
  }
  if (categoryId) return `category:${categoryId}`;
  return '';
}

export function findPlacementOption(options, placementId) {
  return (options || []).find((o) => o.id === placementId) || null;
}

export function getExpiryStatus(expiryDate) {
  if (!isValidIsoDate(expiryDate)) return 'unknown';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(`${expiryDate}T00:00:00`);

  if (expiry < today) return 'expired';

  const limit = new Date(today);
  limit.setMonth(limit.getMonth() + 2);
  if (expiry <= limit) return 'soon';

  return 'ok';
}

/** Stock entero ≥ 0. Productos viejos sin campo se tratan como 1. */
export function getStockQty(product) {
  if (!product) return 0;
  if (typeof product.stock === 'number' && Number.isFinite(product.stock)) {
    return Math.max(0, Math.floor(product.stock));
  }
  if (product.stock == null || product.stock === '') return 1;
  const n = Number(product.stock);
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

export function isAgotado(product) {
  return getStockQty(product) <= 0;
}

export function getInventoryStats(products) {
  let inStock = 0;
  let outOfStock = 0;
  let expiringSoon = 0;
  let expired = 0;

  for (const product of products) {
    if (isAgotado(product)) outOfStock += 1;
    else inStock += 1;

    const expiry = getExpiryStatus(product.expiryDate);
    if (expiry === 'soon') expiringSoon += 1;
    if (expiry === 'expired') expired += 1;
  }

  return {
    total: products.length,
    inStock,
    outOfStock,
    expiringSoon,
    expired,
  };
}

export function formatExpiryDate(expiryDate) {
  if (!isValidIsoDate(expiryDate)) return 'Sin fecha';
  const [y, m, d] = expiryDate.split('-');
  return `${d}/${m}/${y}`;
}

export function validateProductInput(data, { requireCategory = true } = {}) {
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
  } else if (name.length > PRODUCT_LIMITS.nameMax) {
    errors.name = `Máximo ${PRODUCT_LIMITS.nameMax} caracteres.`;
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

  if (requireCategory && !categoryId) {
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

  const stock = Number.isFinite(stockNum) ? Math.max(0, Math.floor(stockNum)) : 0;

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    values: {
      name,
      fraccion: needsFraction ? fraccion : '',
      expiryDate,
      categoryId,
      image,
      stock,
    },
  };
}

export function isSuspended(product) {
  return Boolean(product?.suspended);
}

export function getActiveProducts(products) {
  return products.filter((p) => !isSuspended(p));
}

export function getSuspendedProducts(products) {
  return products.filter((p) => isSuspended(p));
}

export function getProductsForCategory(products, category) {
  if (!category) return [];
  const active = getActiveProducts(products);
  if (category.virtual || category.id === 'todo') return [...active];
  return active.filter((p) => p.categoryId === category.id);
}

export function filterAndSortProducts(products, { sort = 'expiry', query = '' } = {}) {
  const q = sanitizeText(query, 80).toLowerCase();
  let list = [...products];

  if (q) {
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        String(p.fraccion || '')
          .toLowerCase()
          .includes(q),
    );
  }

  list.sort((a, b) => {
    if (sort === 'name') {
      return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
    }

    if (sort === 'date') {
      const da = new Date(a.createdAt || 0).getTime();
      const db = new Date(b.createdAt || 0).getTime();
      return db - da;
    }

    const ea = a.expiryDate || '9999-12-31';
    const eb = b.expiryDate || '9999-12-31';
    if (ea !== eb) return ea.localeCompare(eb);
    return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
  });

  return list;
}

export async function createProduct(data) {
  return apiRequest('/products', { method: 'POST', body: data });
}

export async function updateProduct(productId, data) {
  return apiRequest(`/products/${encodeURIComponent(productId)}`, {
    method: 'PUT',
    body: data,
  });
}

export async function updateProductStock(productId, stockValue) {
  return apiRequest(`/products/${encodeURIComponent(productId)}/stock`, {
    method: 'PATCH',
    body: { stock: stockValue },
  });
}

export async function suspendProduct(productId) {
  return apiRequest(`/products/${encodeURIComponent(productId)}/suspend`, {
    method: 'POST',
  });
}

export async function reactivateProduct(productId) {
  return apiRequest(`/products/${encodeURIComponent(productId)}/reactivate`, {
    method: 'POST',
  });
}

/**
 * Filtro de Suspendidos.
 * belongTo: 'all' | 'fraccion:4' | 'category:patente'
 */
export function filterSuspendedProducts(
  products,
  { query = '', belongTo = 'all', sort = 'name' } = {},
) {
  let list = getSuspendedProducts(products);

  if (belongTo.startsWith('fraccion:')) {
    const frac = belongTo.slice('fraccion:'.length);
    list = list.filter((p) => String(p.fraccion || '') === frac);
  } else if (belongTo.startsWith('category:')) {
    const catId = belongTo.slice('category:'.length);
    list = list.filter((p) => p.categoryId === catId);
  }

  return filterAndSortProducts(list, { query, sort });
}
