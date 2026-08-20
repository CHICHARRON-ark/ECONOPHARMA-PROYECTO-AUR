import { Link } from 'react-router-dom';
import { BRAND } from '../constants/brand';
import LocationMap from '../components/ui/LocationMap';
import ContactDetails from '../components/ui/ContactDetails';
import BusinessHours from '../components/ui/BusinessHours';
import menuImage from '../assets/menu.jpg';

const services = [
  {
    title: 'Consulta médica',
    description: 'Atención general para ti y tu familia.',
    to: '/servicios?s=consultorio-medico',
  },
  {
    title: 'UME Clínica dental',
    description: 'Prevención, estética y tratamientos dentales.',
    to: '/servicios?s=consultorio-dental',
  },
  {
    title: 'UME Laboratorios',
    description: 'Estudios clínicos con resultados oportunos.',
    to: '/servicios?s=laboratorio',
  },
  {
    title: 'Farmacia de genéricos',
    description: 'Medicamentos accesibles, con especialidad en genéricos.',
    to: '/servicios',
  },
];

const benefits = [
  'Atención personalizada',
  'Genéricos y patente accesibles',
  'Horarios amplios',
];

function scrollToContact(event) {
  event.preventDefault();
  document.getElementById('contacto')?.scrollIntoView({ behavior: 'smooth' });
}

export default function Home() {
  return (
    <>
      <section className="hero hero--welcome" aria-label="Bienvenida">
        <div className="hero__media" aria-hidden="true">
          <img src={menuImage} alt="" className="hero__media-img" />
          <div className="hero__media-shade" />
        </div>

        <div className="container hero__content hero__content--welcome">
          <div className="hero__copy">
            <p className="hero__eyebrow">{BRAND.subtitle}</p>
            <h1 className="hero__title hero__title--wide">{BRAND.name}</h1>
            <p className="hero__text">
              Unidad médica y farmacia de genéricos. {BRAND.tagline}.
            </p>
            <div className="hero__actions">
              <Link to="/servicios" className="btn btn--primary btn--hero-cta">
                Ver servicios
              </Link>
              <a
                href="#contacto"
                className="btn btn--outline btn--hero-secondary"
                onClick={scrollToContact}
              >
                Contacto y horarios
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="section container">
        <div className="section__header">
          <h2 className="section__title">Nuestros servicios</h2>
          <Link to="/servicios" className="section__link">
            Ver detalle
          </Link>
        </div>
        <div className="info-grid">
          {services.map((service) => (
            <Link key={service.title} to={service.to} className="info-card info-card--link">
              <h3>{service.title}</h3>
              <p>{service.description}</p>
              <span className="info-card__more">Ver más</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section section--alt">
        <div className="container benefits-row">
          <h2 className="benefits-row__title">¿Por qué elegirnos?</h2>
          <ul className="benefits-row__list">
            {benefits.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      <section id="contacto" className="section container home-contact-section">
        <BusinessHours compact />
        <div className="contact-block">
          <h2 className="section__title">Datos de contacto</h2>
          <ContactDetails />
          <LocationMap />
        </div>
      </section>
    </>
  );
}
