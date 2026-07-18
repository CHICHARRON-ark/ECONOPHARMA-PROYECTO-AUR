import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useInventory } from '../../hooks/useInventory';
import {
  FRACTION_OPTIONS,
  GENERICO_CATEGORY_ID,
  filterSuspendedProducts,
  formatExpiryDate,
  getExpiryStatus,
  getStockQty,
} from '../../services/inventoryService';

const EXPIRY_LABEL = {
  expired: 'Vencido',
  soon: 'Por vencer',
  ok: 'Vigente',
  unknown: 'Sin fecha',
};

function SuspendedCard({ product, categoryName, onReactivate, busy }) {
  const [confirmActivate, setConfirmActivate] = useState(false);
  const expiryStatus = getExpiryStatus(product.expiryDate);
  const stock = getStockQty(product);

  return (
    <article className="suspend-card">
      <div className="suspend-card__media">
        {product.image ? (
          <img src={product.image} alt="" className="suspend-card__img" />
        ) : (
          <div className="suspend-card__img-fallback" aria-hidden="true">
            Rx
          </div>
        )}
      </div>

      <div className="suspend-card__body">
        <h3 className="suspend-card__name">{product.name}</h3>
        <p className="suspend-card__meta">
          {categoryName ? (
            <>
              Apartado: <strong>{categoryName}</strong>
            </>
          ) : null}
          {product.fraccion ? (
            <>
              {categoryName ? ' · ' : null}
              Fracción: <strong>{product.fraccion}</strong>
            </>
          ) : null}
          {' · '}
          <span className={`stock-row__expiry stock-row__expiry--${expiryStatus}`}>
            Caducidad: <strong>{formatExpiryDate(product.expiryDate)}</strong>
            <em>{EXPIRY_LABEL[expiryStatus]}</em>
          </span>
        </p>
        <p className="suspend-card__stock">
          Stock: <strong>{stock}</strong>
          {stock <= 0 ? ' · Agotado' : null}
        </p>
      </div>

      <div className="suspend-card__actions">
        {!confirmActivate ? (
          <button
            type="button"
            className="inv-btn inv-btn--primary suspend-card__reactivate"
            disabled={busy}
            onClick={() => setConfirmActivate(true)}
          >
            Activar
          </button>
        ) : (
          <div className="suspend-card__confirm">
            <p>¿Activar este medicamento?</p>
            <div className="suspend-card__confirm-btns">
              <button
                type="button"
                className="inv-btn inv-btn--ghost"
                disabled={busy}
                onClick={() => setConfirmActivate(false)}
              >
                No
              </button>
              <button
                type="button"
                className="inv-btn inv-btn--primary suspend-card__reactivate"
                disabled={busy}
                onClick={() => onReactivate(product.id)}
              >
                {busy ? 'Activando…' : 'Sí, activar'}
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

export default function InventorySuspended() {
  const { categories, products, reactivate, loading } = useInventory();
  const [query, setQuery] = useState('');
  const [belongTo, setBelongTo] = useState('all');
  const [busyId, setBusyId] = useState(null);

  const categoryMap = useMemo(() => {
    const map = {};
    categories.forEach((c) => {
      map[c.id] = c.name;
    });
    return map;
  }, [categories]);

  const belongFilters = useMemo(() => {
    const filters = [{ id: 'all', label: 'Todos' }];
    FRACTION_OPTIONS.forEach((frac) => {
      filters.push({ id: `fraccion:${frac}`, label: `Fracción ${frac}` });
    });
    categories
      .filter((c) => !c.virtual && c.id !== 'todo' && c.id !== GENERICO_CATEGORY_ID)
      .forEach((c) => {
        filters.push({ id: `category:${c.id}`, label: c.name });
      });
    return filters;
  }, [categories]);

  const list = useMemo(
    () => filterSuspendedProducts(products, { query, belongTo, sort: 'name' }),
    [products, query, belongTo],
  );

  async function handleReactivate(productId) {
    setBusyId(productId);
    try {
      await reactivate(productId);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="inv-dashboard">
      <header className="inv-dashboard__header">
        <p className="inv-dashboard__eyebrow">
          <Link to="/inventario/todo">Inventario</Link> / Suspendidos
        </p>
        <h1>Suspendidos</h1>
      </header>

      <div className="med-toolbar">
        <label className="med-toolbar__search">
          <span className="sr-only">Buscar</span>
          <input
            type="search"
            placeholder="Buscar por nombre…"
            value={query}
            maxLength={80}
            onChange={(e) => setQuery(e.target.value.slice(0, 80))}
          />
        </label>
      </div>

      <div className="med-toolbar__sorts suspend-filters" role="group" aria-label="Filtrar por pertenencia">
        {belongFilters.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`med-toolbar__chip${belongTo === option.id ? ' med-toolbar__chip--active' : ''}`}
            onClick={() => setBelongTo(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="inv-category-empty">
          <p>
            {query || belongTo !== 'all'
              ? 'No hay suspendidos con ese filtro.'
              : 'No hay medicamentos suspendidos.'}
          </p>
        </div>
      ) : (
        <div className="suspend-list">
          {list.map((product) => (
            <SuspendedCard
              key={product.id}
              product={product}
              categoryName={
                product.categoryId === GENERICO_CATEGORY_ID
                  ? null
                  : categoryMap[product.categoryId]
              }
              onReactivate={handleReactivate}
              busy={busyId === product.id || loading}
            />
          ))}
        </div>
      )}
    </div>
  );
}
