const schedules = [
  {
    title: 'Farmacia',
    items: [
      { days: 'Lunes a sábado', hours: '7:00 am – 10:00 pm' },
      { days: 'Domingo', hours: '9:00 am – 5:00 pm' },
    ],
  },
  {
    title: 'Consultorio',
    items: [
      { days: 'Lunes a sábado', hours: '9:00 am – 9:00 pm' },
      { days: 'Domingo', hours: '10:00 am – 5:00 pm' },
    ],
  },
  {
    title: 'Laboratorios',
    items: [
      { days: 'Lunes a sábado', hours: '7:00 am – 12:00 pm' },
      { days: 'Domingo', hours: 'Cerrado' },
    ],
  },
];

export default function BusinessHours({ compact = false }) {
  if (compact) {
    return (
      <div className="hours-block hours-block--compact">
        <h2 className="section__title">Horarios</h2>
        <div className="hours-table" role="table" aria-label="Horarios de atención">
          <div className="hours-table__row hours-table__row--head" role="row">
            <span role="columnheader">Área</span>
            <span role="columnheader">Lunes a sábado</span>
            <span role="columnheader">Domingo</span>
          </div>
          {schedules.map((schedule) => (
            <div key={schedule.title} className="hours-table__row" role="row">
              <strong role="cell">{schedule.title}</strong>
              <span role="cell" data-label="Lunes a sábado">
                {schedule.items[0]?.hours}
              </span>
              <span role="cell" data-label="Domingo">
                {schedule.items[1]?.hours}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="hours-block">
      <h2 className="section__title">Horarios</h2>
      <div className="hours-grid">
        {schedules.map((schedule) => (
          <article key={schedule.title} className="hours-card">
            <h3>{schedule.title}</h3>
            <ul className="hours-list">
              {schedule.items.map((item) => (
                <li key={item.days}>
                  <span className="hours-list__days">{item.days}</span>
                  <span className="hours-list__time">{item.hours}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}
