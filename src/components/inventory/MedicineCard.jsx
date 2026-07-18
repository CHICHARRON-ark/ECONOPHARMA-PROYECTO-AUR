import {
  formatExpiryDate,
  getExpiryStatus,
  getStockQty,
  isAgotado,
} from '../../services/inventoryService';

const STATUS_LABEL = {
  expired: 'Vencido',
  soon: 'Por vencer',
  ok: 'Vigente',
  unknown: 'Sin fecha',
};

export default function MedicineCard({ product, categoryName, onEdit }) {
  const status = getExpiryStatus(product.expiryDate);
  const stock = getStockQty(product);
  const agotado = isAgotado(product);

  return (
    <article
      className={`med-card med-card--${status}${agotado ? ' med-card--agotado' : ''}`}
    >
      <div className="med-card__media">
        {product.image ? (
          <img src={product.image} alt="" className="med-card__img" />
        ) : (
          <div className="med-card__img-fallback" aria-hidden="true">
            Rx
          </div>
        )}
      </div>

      <div className="med-card__body">
        <div className="med-card__title-row">
          <h3 className="med-card__name">{product.name}</h3>
          {agotado ? (
            <span className="med-card__badge med-card__badge--out">Agotado</span>
          ) : (
            <span className="med-card__badge med-card__badge--stock">Stock: {stock}</span>
          )}
        </div>
        <p className="med-card__meta">
          {product.fraccion ? (
            <>
              Fracción: <strong>{product.fraccion}</strong>
              {categoryName ? ' · ' : null}
            </>
          ) : null}
          {categoryName ? (
            <>
              Apartado: <strong>{categoryName}</strong>
            </>
          ) : null}
        </p>

        <div className={`med-card__expiry med-card__expiry--${status}`}>
          <span className="med-card__expiry-label">Caducidad</span>
          <strong className="med-card__expiry-date">{formatExpiryDate(product.expiryDate)}</strong>
          <span className="med-card__expiry-status">{STATUS_LABEL[status]}</span>
        </div>
      </div>

      <div className="med-card__actions">
        <button type="button" className="inv-btn inv-btn--primary med-card__edit" onClick={onEdit}>
          Editar
        </button>
      </div>
    </article>
  );
}
