import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import {
  mapCategoryRow,
  mapProductRow,
  slugify,
  sortCategories,
  validateCategoryName,
  validateProductInput,
  validateStock,
} from '../validation.js';

const router = Router();

router.use(requireAuth);

router.get('/categories', async (_req, res) => {
  try {
    const rows = await query('SELECT * FROM categories ORDER BY created_at ASC');
    const categories = sortCategories(rows.map(mapCategoryRow));
    return res.json({ ok: true, categories });
  } catch (err) {
    console.error('[categories GET]', err);
    return res.status(500).json({ ok: false, error: 'No se pudieron cargar los apartados.' });
  }
});

router.post('/categories', async (req, res) => {
  try {
    const validation = validateCategoryName(req.body?.name);
    if (!validation.ok) {
      return res.status(400).json({ ok: false, errors: validation.errors });
    }

    const slug = slugify(validation.values.name) || `cat-${Date.now()}`;
    const existing = await query(
      'SELECT id FROM categories WHERE slug = :slug OR LOWER(name) = :name LIMIT 1',
      { slug, name: validation.values.name.toLowerCase() },
    );
    if (existing.length) {
      return res.status(400).json({ ok: false, errors: { name: 'Ese apartado ya existe.' } });
    }

    const id = `custom-${slug}-${Date.now()}`;
    await query(
      `INSERT INTO categories (id, name, slug, is_system, is_virtual, icon)
       VALUES (:id, :name, :slug, 0, 0, 'custom')`,
      { id, name: validation.values.name, slug },
    );

    const rows = await query('SELECT * FROM categories ORDER BY created_at ASC');
    const categories = sortCategories(rows.map(mapCategoryRow));
    const category = categories.find((c) => c.id === id);
    return res.status(201).json({ ok: true, category, categories });
  } catch (err) {
    console.error('[categories POST]', err);
    return res.status(500).json({ ok: false, error: 'No se pudo crear el apartado.' });
  }
});

router.get('/products', async (_req, res) => {
  try {
    const rows = await query('SELECT * FROM products ORDER BY created_at DESC');
    return res.json({ ok: true, products: rows.map(mapProductRow) });
  } catch (err) {
    console.error('[products GET]', err);
    return res.status(500).json({ ok: false, error: 'No se pudieron cargar los medicamentos.' });
  }
});

router.post('/products', async (req, res) => {
  try {
    const validation = validateProductInput(req.body || {});
    if (!validation.ok) {
      return res.status(400).json({ ok: false, errors: validation.errors });
    }

    const cats = await query(
      'SELECT id, is_virtual FROM categories WHERE id = :id LIMIT 1',
      { id: validation.values.categoryId },
    );
    if (!cats.length || cats[0].is_virtual) {
      return res.status(400).json({ ok: false, errors: { categoryId: 'Apartado no válido.' } });
    }

    const id = `med-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await query(
      `INSERT INTO products
        (id, name, category_id, fraccion, expiry_date, stock, image, suspended)
       VALUES
        (:id, :name, :categoryId, :fraccion, :expiryDate, :stock, :image, 0)`,
      {
        id,
        name: validation.values.name,
        categoryId: validation.values.categoryId,
        fraccion: validation.values.fraccion,
        expiryDate: validation.values.expiryDate,
        stock: validation.values.stock,
        image: validation.values.image || null,
      },
    );

    const [product] = await query('SELECT * FROM products WHERE id = :id LIMIT 1', { id });
    const all = await query('SELECT * FROM products ORDER BY created_at DESC');
    return res.status(201).json({
      ok: true,
      product: mapProductRow(product),
      products: all.map(mapProductRow),
    });
  } catch (err) {
    console.error('[products POST]', err);
    return res.status(500).json({ ok: false, error: 'No se pudo crear el medicamento.' });
  }
});

router.put('/products/:id', async (req, res) => {
  try {
    const productId = req.params.id;
    const existing = await query('SELECT id FROM products WHERE id = :id LIMIT 1', {
      id: productId,
    });
    if (!existing.length) {
      return res.status(404).json({ ok: false, error: 'Medicamento no encontrado.' });
    }

    const validation = validateProductInput(req.body || {});
    if (!validation.ok) {
      return res.status(400).json({ ok: false, errors: validation.errors });
    }

    const cats = await query(
      'SELECT id, is_virtual FROM categories WHERE id = :id LIMIT 1',
      { id: validation.values.categoryId },
    );
    if (!cats.length || cats[0].is_virtual) {
      return res.status(400).json({ ok: false, errors: { categoryId: 'Apartado no válido.' } });
    }

    await query(
      `UPDATE products SET
         name = :name,
         category_id = :categoryId,
         fraccion = :fraccion,
         expiry_date = :expiryDate,
         stock = :stock,
         image = :image
       WHERE id = :id`,
      {
        id: productId,
        name: validation.values.name,
        categoryId: validation.values.categoryId,
        fraccion: validation.values.fraccion,
        expiryDate: validation.values.expiryDate,
        stock: validation.values.stock,
        image: validation.values.image || null,
      },
    );

    const [product] = await query('SELECT * FROM products WHERE id = :id LIMIT 1', {
      id: productId,
    });
    const all = await query('SELECT * FROM products ORDER BY created_at DESC');
    return res.json({
      ok: true,
      product: mapProductRow(product),
      products: all.map(mapProductRow),
    });
  } catch (err) {
    console.error('[products PUT]', err);
    return res.status(500).json({ ok: false, error: 'No se pudo actualizar el medicamento.' });
  }
});

router.patch('/products/:id/stock', async (req, res) => {
  try {
    const productId = req.params.id;
    const existing = await query('SELECT id FROM products WHERE id = :id LIMIT 1', {
      id: productId,
    });
    if (!existing.length) {
      return res.status(404).json({ ok: false, error: 'Medicamento no encontrado.' });
    }

    const stockValidation = validateStock(req.body?.stock);
    if (!stockValidation.ok) {
      return res.status(400).json({ ok: false, error: stockValidation.error });
    }

    await query('UPDATE products SET stock = :stock WHERE id = :id', {
      id: productId,
      stock: stockValidation.stock,
    });

    const [product] = await query('SELECT * FROM products WHERE id = :id LIMIT 1', {
      id: productId,
    });
    const all = await query('SELECT * FROM products ORDER BY created_at DESC');
    return res.json({
      ok: true,
      product: mapProductRow(product),
      products: all.map(mapProductRow),
    });
  } catch (err) {
    console.error('[products PATCH stock]', err);
    return res.status(500).json({ ok: false, error: 'No se pudo actualizar el stock.' });
  }
});

router.post('/products/:id/suspend', async (req, res) => {
  try {
    const productId = req.params.id;
    const existing = await query('SELECT id FROM products WHERE id = :id LIMIT 1', {
      id: productId,
    });
    if (!existing.length) {
      return res.status(404).json({ ok: false, error: 'Medicamento no encontrado.' });
    }

    await query(
      'UPDATE products SET suspended = 1, suspended_at = CURRENT_TIMESTAMP(3) WHERE id = :id',
      { id: productId },
    );

    const [product] = await query('SELECT * FROM products WHERE id = :id LIMIT 1', {
      id: productId,
    });
    const all = await query('SELECT * FROM products ORDER BY created_at DESC');
    return res.json({
      ok: true,
      product: mapProductRow(product),
      products: all.map(mapProductRow),
    });
  } catch (err) {
    console.error('[products suspend]', err);
    return res.status(500).json({ ok: false, error: 'No se pudo suspender el medicamento.' });
  }
});

router.post('/products/:id/reactivate', async (req, res) => {
  try {
    const productId = req.params.id;
    const existing = await query('SELECT id FROM products WHERE id = :id LIMIT 1', {
      id: productId,
    });
    if (!existing.length) {
      return res.status(404).json({ ok: false, error: 'Medicamento no encontrado.' });
    }

    await query(
      'UPDATE products SET suspended = 0, suspended_at = NULL WHERE id = :id',
      { id: productId },
    );

    const [product] = await query('SELECT * FROM products WHERE id = :id LIMIT 1', {
      id: productId,
    });
    const all = await query('SELECT * FROM products ORDER BY created_at DESC');
    return res.json({
      ok: true,
      product: mapProductRow(product),
      products: all.map(mapProductRow),
    });
  } catch (err) {
    console.error('[products reactivate]', err);
    return res.status(500).json({ ok: false, error: 'No se pudo activar el medicamento.' });
  }
});

export default router;
