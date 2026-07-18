import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useInventory } from '../../hooks/useInventory';
import {
  filterAndSortProducts,
  findCategoryById,
  getProductsForCategory,
  PRODUCT_SORTS,
} from '../../services/inventoryService';
import MedicineCard from '../../components/inventory/MedicineCard';
import ProductFormModal from '../../components/inventory/ProductFormModal';
import InventoryStatsChart from '../../components/inventory/InventoryStatsChart';

export default function InventoryCategory() {
  const { categoryId } = useParams();
  const { categories, products } = useInventory();
  const category = findCategoryById(categories, categoryId);

  const [sort, setSort] = useState('expiry');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const assignableCategories = useMemo(
    () => categories.filter((c) => !c.virtual && c.id !== 'todo'),
    [categories],
  );

  const categoryMap = useMemo(() => {
    const map = {};
    categories.forEach((c) => {
      map[c.id] = c.name;
    });
    return map;
  }, [categories]);

  const baseList = useMemo(() => {
    if (!category) return [];
    return getProductsForCategory(products, category);
  }, [category, products]);

  const list = useMemo(
    () => filterAndSortProducts(baseList, { sort, query }),
    [baseList, sort, query],
  );

  if (!category) {
    return (
      <div className="inv-dashboard">
        <header className="inv-dashboard__header">
          <h1>Apartado no encontrado</h1>
          <p>El apartado solicitado no existe en el inventario local.</p>
        </header>
        <Link to="/inventario/todo" className="inv-btn inv-btn--primary">
          Volver a Todo
        </Link>
      </div>
    );
  }

  const defaultCategoryId =
    category.virtual || category.id === 'todo'
      ? assignableCategories[0]?.id || ''
      : category.id;

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(product) {
    setEditing(product);
    setModalOpen(true);
  }

  return (
    <div className="inv-dashboard">
      <header className="inv-dashboard__header inv-dashboard__header--row">
        <div>
          <p className="inv-dashboard__eyebrow">
            <Link to="/inventario/todo">Inventario</Link> / {category.name}
          </p>
          <h1>{category.name}</h1>
        </div>
        <button type="button" className="inv-btn inv-btn--primary" onClick={openCreate}>
          + Agregar medicamento
        </button>
      </header>

      <InventoryStatsChart products={baseList} title={`Resumen · ${category.name}`} />

      <div className="med-toolbar">
        <label className="med-toolbar__search">
          <span className="sr-only">Buscar</span>
          <input
            type="search"
            placeholder="Buscar por nombre o fracción…"
            value={query}
            maxLength={80}
            onChange={(e) => setQuery(e.target.value.slice(0, 80))}
          />
        </label>

        <div className="med-toolbar__sorts" role="group" aria-label="Ordenar por">
          {PRODUCT_SORTS.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`med-toolbar__chip${sort === option.id ? ' med-toolbar__chip--active' : ''}`}
              onClick={() => setSort(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <div className="inv-category-empty">
          <p>
            {query
              ? 'No hay resultados con ese filtro.'
              : 'Aún no hay medicamentos en este apartado.'}
          </p>
          {!query && (
            <button type="button" className="inv-btn inv-btn--primary" onClick={openCreate}>
              Agregar el primero
            </button>
          )}
        </div>
      ) : (
        <div className="med-list">
          {list.map((product) => (
            <MedicineCard
              key={product.id}
              product={product}
              categoryName={
                category.virtual || category.id === 'todo'
                  ? categoryMap[product.categoryId]
                  : null
              }
              onEdit={() => openEdit(product)}
            />
          ))}
        </div>
      )}

      <ProductFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        product={editing}
        defaultCategoryId={defaultCategoryId}
        assignableCategories={assignableCategories}
        lockCategory={!(category.virtual || category.id === 'todo')}
      />
    </div>
  );
}
