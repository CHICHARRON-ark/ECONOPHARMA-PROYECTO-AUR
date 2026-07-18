import { useCallback, useEffect, useState } from 'react';
import {
  addCategory,
  createProduct,
  getCategories,
  getProducts,
  initInventoryDb,
  reactivateProduct,
  suspendProduct,
  updateProduct,
  updateProductStock,
} from '../services/inventoryService';
import { InventoryContext } from './inventory-context';

export function InventoryProvider({ children }) {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        const data = await initInventoryDb();
        if (!active) return;
        setCategories(data.categories);
        setProducts(data.products);
      } catch (err) {
        console.error(err);
        if (active) {
          setCategories([]);
          setProducts([]);
        }
      } finally {
        if (active) setReady(true);
      }
    }

    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [cats, prods] = await Promise.all([getCategories(), getProducts()]);
      setCategories(cats);
      setProducts(prods);
    } finally {
      setLoading(false);
    }
  }, []);

  const createCategory = useCallback(async (name) => {
    setLoading(true);
    try {
      const result = await addCategory(name);
      if (result.ok) {
        setCategories(result.categories);
      }
      return result;
    } finally {
      setLoading(false);
    }
  }, []);

  const saveProduct = useCallback(async (data, productId = null) => {
    setLoading(true);
    try {
      const result = productId
        ? await updateProduct(productId, data)
        : await createProduct(data);
      if (result.ok) {
        setProducts(result.products);
      }
      return result;
    } finally {
      setLoading(false);
    }
  }, []);

  const saveStock = useCallback(async (productId, stock) => {
    const result = await updateProductStock(productId, stock);
    if (result.ok) {
      setProducts(result.products);
    }
    return result;
  }, []);

  const suspend = useCallback(async (productId) => {
    setLoading(true);
    try {
      const result = await suspendProduct(productId);
      if (result.ok) {
        setProducts(result.products);
      }
      return result;
    } finally {
      setLoading(false);
    }
  }, []);

  const reactivate = useCallback(async (productId) => {
    setLoading(true);
    try {
      const result = await reactivateProduct(productId);
      if (result.ok) {
        setProducts(result.products);
      }
      return result;
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <InventoryContext.Provider
      value={{
        categories,
        products,
        ready,
        loading,
        refresh,
        createCategory,
        saveProduct,
        saveStock,
        suspend,
        reactivate,
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
}
