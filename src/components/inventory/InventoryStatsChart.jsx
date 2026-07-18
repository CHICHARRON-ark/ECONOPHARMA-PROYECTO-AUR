import { getInventoryStats } from '../../services/inventoryService';

const SIZE = 96;
const STROKE = 10;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function CircularStat({ label, value, total, tone }) {
  const safeTotal = Math.max(total, 1);
  const ratio = Math.min(1, value / safeTotal);
  const offset = CIRCUMFERENCE * (1 - ratio);

  return (
    <div className={`inv-ring inv-ring--${tone}`}>
      <div className="inv-ring__visual" aria-hidden="true">
        <svg className="inv-ring__svg" width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
          <circle
            className="inv-ring__track"
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            strokeWidth={STROKE}
          />
          <circle
            className="inv-ring__progress"
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={offset}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          />
        </svg>
        <strong className="inv-ring__value">{value}</strong>
      </div>
      <p className="inv-ring__label">{label}</p>
    </div>
  );
}

export default function InventoryStatsChart({ products, title = 'Resumen' }) {
  const stats = getInventoryStats(products);
  const base = Math.max(stats.total, 1);

  const items = [
    { id: 'stock', label: 'En stock', value: stats.inStock, tone: 'ok' },
    { id: 'out', label: 'Agotados', value: stats.outOfStock, tone: 'out' },
    { id: 'soon', label: 'Próx. a caducar', value: stats.expiringSoon, tone: 'soon' },
    { id: 'expired', label: 'Vencidos', value: stats.expired, tone: 'expired' },
  ];

  return (
    <section className="inv-stats" aria-label={title}>
      <h2 className="inv-stats__title">{title}</h2>

      <div className="inv-stats__rings" role="img" aria-label="Resumen circular del inventario">
        {items.map((item) => (
          <CircularStat
            key={item.id}
            label={item.label}
            value={item.value}
            total={base}
            tone={item.tone}
          />
        ))}
      </div>
    </section>
  );
}
