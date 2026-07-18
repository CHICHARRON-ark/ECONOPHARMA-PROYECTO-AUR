import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useInventory } from '../../hooks/useInventory';
import {
  FRACTION_OPTIONS,
  PRODUCT_LIMITS,
  categoryUsesFraction,
  findPlacementOption,
  getPlacementOptions,
  getStockQty,
  resolvePlacementId,
  todayIsoDate,
} from '../../services/inventoryService';

function readImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve('');
      return;
    }
    if (!file.type.startsWith('image/')) {
      reject(new Error('El archivo debe ser una imagen.'));
      return;
    }
    if (file.size > PRODUCT_LIMITS.imageMaxBytes) {
      reject(new Error('La imagen supera el tamaño permitido.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.readAsDataURL(file);
  });
}

export default function ProductFormModal({
  open,
  onClose,
  product = null,
  defaultCategoryId = '',
  assignableCategories = [],
  lockCategory = false,
}) {
  const { saveProduct, loading, suspend } = useInventory();
  const titleId = useId();
  const nameRef = useRef(null);
  const minExpiry = todayIsoDate();

  const placementOptions = useMemo(
    () => getPlacementOptions(assignableCategories),
    [assignableCategories],
  );

  const placementGroups = useMemo(() => {
    const groups = [];
    const seen = new Map();
    placementOptions.forEach((opt) => {
      if (!seen.has(opt.group)) {
        seen.set(opt.group, []);
        groups.push({ label: opt.group, options: seen.get(opt.group) });
      }
      seen.get(opt.group).push(opt);
    });
    return groups;
  }, [placementOptions]);

  const lockedCategoryId = lockCategory ? defaultCategoryId : '';

  const [name, setName] = useState('');
  const [fraccion, setFraccion] = useState(FRACTION_OPTIONS[0]);
  const [expiryDate, setExpiryDate] = useState('');
  const [placementId, setPlacementId] = useState(placementOptions[0]?.id || '');
  const [stock, setStock] = useState('1');
  const [image, setImage] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [confirmSuspend, setConfirmSuspend] = useState(false);
  const [suspending, setSuspending] = useState(false);

  const selectedPlacement = findPlacementOption(placementOptions, placementId);

  const effectiveCategoryId = lockCategory
    ? lockedCategoryId || defaultCategoryId
    : selectedPlacement?.categoryId || '';

  const effectiveFraccion = lockCategory
    ? categoryUsesFraction(effectiveCategoryId)
      ? fraccion
      : ''
    : selectedPlacement?.fraccion ?? '';

  const showFraction = lockCategory && categoryUsesFraction(effectiveCategoryId);

  const lockedCategoryName = useMemo(() => {
    if (!lockCategory) return '';
    return assignableCategories.find((c) => c.id === effectiveCategoryId)?.name || '';
  }, [lockCategory, assignableCategories, effectiveCategoryId]);

  useEffect(() => {
    if (!open) return undefined;

    const resetId = setTimeout(() => {
      const nextCategory =
        (lockCategory ? defaultCategoryId : product?.categoryId || defaultCategoryId) ||
        assignableCategories[0]?.id ||
        '';
      const nextFraction = FRACTION_OPTIONS.includes(product?.fraccion)
        ? product.fraccion
        : FRACTION_OPTIONS[0];
      const nextPlacement = product
        ? resolvePlacementId(product.categoryId, product.fraccion)
        : resolvePlacementId(
            nextCategory,
            categoryUsesFraction(nextCategory) ? FRACTION_OPTIONS[0] : '',
          ) ||
          placementOptions[0]?.id ||
          '';

      setName(product?.name || '');
      setFraccion(nextFraction);
      setExpiryDate(product?.expiryDate || '');
      setPlacementId(nextPlacement);
      setStock(String(product ? getStockQty(product) : 1).slice(0, PRODUCT_LIMITS.stockDigits));
      setImage(product?.image || '');
      setErrors({});
      setFormError('');
      setConfirmSuspend(false);
      setSuspending(false);
    }, 0);

    const focusId = setTimeout(() => nameRef.current?.focus(), 50);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      clearTimeout(resetId);
      clearTimeout(focusId);
      document.body.style.overflow = prev;
    };
  }, [open, product, defaultCategoryId, assignableCategories, lockCategory, placementOptions]);

  useEffect(() => {
    if (!open) return undefined;
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function handleImageChange(e) {
    const file = e.target.files?.[0];
    setFormError('');
    try {
      const dataUrl = await readImageFile(file);
      setImage(dataUrl);
      if (errors.image) setErrors((prev) => ({ ...prev, image: undefined }));
    } catch (err) {
      setFormError(err.message || 'No se pudo cargar la imagen.');
      e.target.value = '';
    }
  }

  function handleStockChange(e) {
    const digits = e.target.value.replace(/\D/g, '').slice(0, PRODUCT_LIMITS.stockDigits);
    setStock(digits);
    if (errors.stock) setErrors((prev) => ({ ...prev, stock: undefined }));
  }

  function handleExpiryChange(e) {
    const value = e.target.value;
    if (value && value < minExpiry) {
      setExpiryDate(minExpiry);
      setErrors((prev) => ({
        ...prev,
        expiryDate: 'No se permiten fechas pasadas.',
      }));
      return;
    }
    setExpiryDate(value);
    if (errors.expiryDate) setErrors((prev) => ({ ...prev, expiryDate: undefined }));
  }

  const isEdit = Boolean(product?.id);

  const originalStock = product ? getStockQty(product) : 1;
  const originalPlacement = resolvePlacementId(product?.categoryId, product?.fraccion);
  const originalFractionValue = showFraction
    ? FRACTION_OPTIONS.includes(product?.fraccion)
      ? product.fraccion
      : FRACTION_OPTIONS[0]
    : '';

  const isDirty = isEdit
    ? name.trim() !== (product?.name || '').trim() ||
      (lockCategory
        ? showFraction && fraccion !== originalFractionValue
        : placementId !== originalPlacement) ||
      expiryDate !== (product?.expiryDate || '') ||
      (stock === '' ? NaN : Number(stock)) !== originalStock ||
      (image || '') !== (product?.image || '') ||
      effectiveCategoryId !== (product?.categoryId || '') ||
      String(effectiveFraccion || '') !== String(product?.fraccion || '')
    : Boolean(name.trim() || expiryDate || stock !== '1' || image);

  const canSubmit =
    !loading &&
    !suspending &&
    (isEdit ? isDirty : Boolean(name.trim() && expiryDate && stock !== '' && effectiveCategoryId));

  async function handleSuspend() {
    if (!product?.id) return;
    if (!confirmSuspend) {
      setConfirmSuspend(true);
      return;
    }

    setSuspending(true);
    setFormError('');
    try {
      const result = await suspend(product.id);
      if (!result.ok) {
        setFormError(result.error || 'No se pudo suspender.');
        setConfirmSuspend(false);
        return;
      }
      onClose();
    } finally {
      setSuspending(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!canSubmit) return;
    setFormError('');

    const result = await saveProduct(
      {
        name,
        fraccion: effectiveFraccion,
        expiryDate,
        categoryId: effectiveCategoryId,
        image,
        stock: stock === '' ? '' : Number(stock),
      },
      product?.id || null,
    );

    if (!result.ok) {
      if (result.errors) {
        setErrors(result.errors);
        return;
      }
      setFormError(result.error || 'No se pudo guardar.');
      return;
    }

    onClose();
  }

  return (
    <div className="inv-modal" role="presentation">
      <button type="button" className="inv-modal__backdrop" aria-label="Cerrar" onClick={onClose} />
      <div
        className="inv-modal__dialog inv-modal__dialog--wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <h2 id={titleId}>{isEdit ? 'Editar medicamento' : 'Agregar medicamento'}</h2>
        <p className="inv-modal__lead">
          Completa los datos. La fecha de caducidad es el campo más importante.
          {lockCategory && lockedCategoryName ? (
            <>
              {' '}
              Apartado: <strong>{lockedCategoryName}</strong>.
            </>
          ) : (
            <> Elige una fracción de Genérico u otro apartado (Mostrador, Patente…).</>
          )}
        </p>

        <form className="inv-product-form" onSubmit={handleSubmit} noValidate>
          {formError && (
            <div className="form-error-banner" role="alert">
              {formError}
            </div>
          )}

          <div className="inv-product-form__grid">
            <div className="inv-product-form__preview">
              {image ? (
                <img src={image} alt="" className="inv-product-form__img" />
              ) : (
                <div className="inv-product-form__placeholder">Sin imagen</div>
              )}
              <label className="inv-btn inv-btn--ghost inv-product-form__file">
                {image ? 'Cambiar imagen' : 'Subir imagen'}
                <input type="file" accept="image/*" onChange={handleImageChange} hidden />
              </label>
              {image && (
                <button
                  type="button"
                  className="inv-btn inv-btn--ghost"
                  onClick={() => setImage('')}
                >
                  Quitar imagen
                </button>
              )}
              {errors.image && <p className="inv-modal__error">{errors.image}</p>}
            </div>

            <div className="inv-product-form__fields">
              <label className="inv-modal__label" htmlFor="med-name">
                Nombre
              </label>
              <input
                ref={nameRef}
                id="med-name"
                className="inv-modal__input"
                maxLength={PRODUCT_LIMITS.nameMax}
                value={name}
                onChange={(e) => {
                  setName(e.target.value.slice(0, PRODUCT_LIMITS.nameMax));
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                required
              />
              {errors.name && <p className="inv-modal__error">{errors.name}</p>}

              {!lockCategory && (
                <>
                  <label className="inv-modal__label" htmlFor="med-placement">
                    Apartado / fracción
                  </label>
                  <select
                    id="med-placement"
                    className="inv-modal__input"
                    value={placementId}
                    onChange={(e) => {
                      setPlacementId(e.target.value);
                      if (errors.categoryId || errors.fraccion) {
                        setErrors((prev) => ({
                          ...prev,
                          categoryId: undefined,
                          fraccion: undefined,
                        }));
                      }
                    }}
                  >
                    {placementGroups.map((group) => (
                      <optgroup key={group.label} label={group.label}>
                        {group.options.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  {(errors.categoryId || errors.fraccion) && (
                    <p className="inv-modal__error">{errors.categoryId || errors.fraccion}</p>
                  )}
                </>
              )}

              {showFraction && (
                <>
                  <label className="inv-modal__label" htmlFor="med-fraccion">
                    Fracción
                  </label>
                  <select
                    id="med-fraccion"
                    className="inv-modal__input"
                    value={fraccion}
                    onChange={(e) => {
                      setFraccion(e.target.value);
                      if (errors.fraccion) setErrors((prev) => ({ ...prev, fraccion: undefined }));
                    }}
                  >
                    {FRACTION_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {errors.fraccion && <p className="inv-modal__error">{errors.fraccion}</p>}
                </>
              )}

              <label className="inv-modal__label" htmlFor="med-stock">
                Stock (0 = agotado)
              </label>
              <input
                id="med-stock"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={PRODUCT_LIMITS.stockDigits}
                className="inv-modal__input"
                value={stock}
                onChange={handleStockChange}
                required
              />
              {errors.stock && <p className="inv-modal__error">{errors.stock}</p>}

              <label className="inv-modal__label" htmlFor="med-expiry">
                Fecha de caducidad
              </label>
              <input
                id="med-expiry"
                type="date"
                className="inv-modal__input inv-modal__input--expiry"
                min={minExpiry}
                value={expiryDate}
                onChange={handleExpiryChange}
                required
              />
              {errors.expiryDate && <p className="inv-modal__error">{errors.expiryDate}</p>}
            </div>
          </div>

          <div className="inv-modal__actions">
            <button type="button" className="inv-btn inv-btn--ghost" onClick={onClose}>
              Cancelar
            </button>
            <button
              type="submit"
              className="inv-btn inv-btn--primary"
              disabled={!canSubmit}
            >
              {loading ? 'Guardando…' : isEdit ? 'Guardar cambios' : 'Agregar'}
            </button>
          </div>

          {isEdit && (
            <div className="inv-modal__suspend">
              {!confirmSuspend ? (
                <button
                  type="button"
                  className="inv-btn inv-btn--danger inv-btn--block"
                  disabled={loading || suspending}
                  onClick={handleSuspend}
                >
                  Suspender
                </button>
              ) : (
                <div className="inv-modal__suspend-confirm">
                  <p>¿Mover este medicamento a Suspendidos?</p>
                  <div className="inv-modal__actions">
                    <button
                      type="button"
                      className="inv-btn inv-btn--ghost"
                      disabled={suspending}
                      onClick={() => setConfirmSuspend(false)}
                    >
                      No
                    </button>
                    <button
                      type="button"
                      className="inv-btn inv-btn--danger"
                      disabled={suspending}
                      onClick={handleSuspend}
                    >
                      {suspending ? 'Suspendiendo…' : 'Sí, suspender'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
