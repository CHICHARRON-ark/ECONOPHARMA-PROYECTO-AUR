import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useInventory } from '../../hooks/useInventory';
import {
  PRODUCT_LIMITS,
  PRODUCT_SORTS,
  filterAndSortProducts,
  formatExpiryDate,
  getActiveProducts,
  getExpiryStatus,
  getStockQty,
} from '../../services/inventoryService';

const EXPIRY_LABEL = {
  expired: 'Vencido',
  soon: 'Por vencer',
  ok: 'Vigente',
  unknown: 'Sin fecha',
};

function StockRow({ product, categoryName, onConfirm, busyId }) {
  const saved = getStockQty(product);
  const expiryStatus = getExpiryStatus(product.expiryDate);
  const [draft, setDraft] = useState(String(saved));
  const [error, setError] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => {
      setDraft(String(saved));
      setError('');
    }, 0);
    return () => clearTimeout(id);
  }, [saved, product.id]);

  useEffect(() => {
    if (!justSaved) return undefined;
    const id = setTimeout(() => setJustSaved(false), 1200);
    return () => clearTimeout(id);
  }, [justSaved]);

  const draftNum = draft === '' ? NaN : Number(draft);
  const dirty = draft !== String(saved);
  const canConfirm =
    dirty &&
    Number.isInteger(draftNum) &&
    draftNum >= 0 &&
    draftNum <= PRODUCT_LIMITS.stockMax;

  function setQty(next) {
    const clamped = Math.max(0, Math.min(PRODUCT_LIMITS.stockMax, next));
    setDraft(String(clamped));
    setError('');
    setJustSaved(false);
  }

  function handleInput(e) {
    const digits = e.target.value.replace(/\D/g, '').slice(0, PRODUCT_LIMITS.stockDigits);
    setDraft(digits);
    setError('');
    setJustSaved(false);
  }

  async function handleConfirm() {
    if (!canConfirm) return;
    setError('');
    const result = await onConfirm(product.id, draftNum);
    if (!result.ok) {
      setError(result.error || 'No se pudo guardar.');
      return;
    }
    setJustSaved(true);
  }

  const busy = busyId === product.id;

  return (
    <article
      className={`stock-row${dirty ? ' stock-row--dirty' : ''}${
        getStockQty(product) <= 0 ? ' stock-row--out' : ''
      }${justSaved ? ' stock-row--saved' : ''}`}
    >
      <div className="stock-row__media">
        {product.image ? (
          <img src={product.image} alt="" className="stock-row__img" />
        ) : (
          <div className="stock-row__img-fallback" aria-hidden="true">
            Rx
          </div>
        )}
      </div>

      <div className="stock-row__info">
        <h3 className="stock-row__name">{product.name}</h3>
        <p className="stock-row__meta">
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
          {product.fraccion || categoryName ? ' · ' : null}
          <span className={`stock-row__expiry stock-row__expiry--${expiryStatus}`}>
            Caducidad: <strong>{formatExpiryDate(product.expiryDate)}</strong>
            <em>{EXPIRY_LABEL[expiryStatus]}</em>
          </span>
        </p>
        {error && (
          <p className="stock-row__msg stock-row__msg--error" role="alert">
            {error}
          </p>
        )}
        {justSaved && (
          <p className="stock-row__msg stock-row__msg--ok" role="status">
            ✓ Stock actualizado
          </p>
        )}
      </div>

      <div className="stock-row__controls">
        <div className="stock-stepper" aria-label={`Stock de ${product.name}`}>
          <button
            type="button"
            className="stock-stepper__btn"
            aria-label="Restar"
            disabled={busy || draftNum <= 0}
            onClick={() => setQty((Number.isFinite(draftNum) ? draftNum : saved) - 1)}
          >
            −
          </button>
          <input
            className={`stock-stepper__input${justSaved ? ' stock-stepper__input--saved' : ''}`}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={PRODUCT_LIMITS.stockDigits}
            value={draft}
            disabled={busy}
            onChange={handleInput}
            aria-label="Cantidad en stock"
          />
          <button
            type="button"
            className="stock-stepper__btn"
            aria-label="Sumar"
            disabled={busy || draftNum >= PRODUCT_LIMITS.stockMax}
            onClick={() => setQty((Number.isFinite(draftNum) ? draftNum : saved) + 1)}
          >
            +
          </button>
        </div>

        <button
          type="button"
          className={`inv-btn inv-btn--primary stock-row__confirm${
            justSaved ? ' stock-row__confirm--saved' : ''
          }`}
          disabled={!canConfirm || busy}
          onClick={handleConfirm}
        >
          {busy ? '…' : justSaved ? '¡Listo!' : 'Confirmar'}
        </button>
      </div>
    </article>
  );
}

export default function InventoryModify() {
  const { categories, products, saveStock } = useInventory();
  const [sort, setSort] = useState('name');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState(null);

  const categoryMap = useMemo(() => {
    const map = {};
    categories.forEach((c) => {
      map[c.id] = c.name;
    });
    return map;
  }, [categories]);

  const list = useMemo(
    () => filterAndSortProducts(getActiveProducts(products), { sort, query }),
    [products, sort, query],
  );

  async function handleConfirm(productId, stock) {
    setBusyId(productId);
    try {
      return await saveStock(productId, stock);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="inv-dashboard">
      <header className="inv-dashboard__header">
        <p className="inv-dashboard__eyebrow">
          <Link to="/inventario/todo">Inventario</Link> / Modificar
        </p>
        <h1>Modificar</h1>
      </header>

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
              : 'Aún no hay medicamentos registrados.'}
          </p>
        </div>
      ) : (
        <div className="stock-list">
          {list.map((product) => (
            <StockRow
              key={product.id}
              product={product}
              categoryName={categoryMap[product.categoryId]}
              onConfirm={handleConfirm}
              busyId={busyId}
            />
          ))}
        </div>
      )}
    </div>
  );
}
