import Image from "next/image";
import Link from "next/link";

import { BrandLogo } from "@/components/brand-logo";
import { ModuleLogo } from "@/components/module-logo";
import { academicModules } from "@/lib/academic-modules";

import brandBoard from "../../public/images/pantalla_ratio.png";

type IconName =
  | (typeof academicModules)[number]["icon"]
  | "home"
  | "building"
  | "users"
  | "graduation"
  | "shield"
  | "search"
  | "bell"
  | "arrow"
  | "plus"
  | "location"
  | "settings"
  | "reports";

const iconPaths: Record<IconName, string> = {
  home: "M3 11.5 12 4l9 7.5M5.5 10.5V20h13v-9.5M9 20v-6h6v6",
  book: "M4 5.5A3.5 3.5 0 0 1 7.5 2H11v18H7.5A3.5 3.5 0 0 0 4 23.5Zm16 0A3.5 3.5 0 0 0 16.5 2H13v18h3.5a3.5 3.5 0 0 1 3.5 3.5Z",
  document: "M6 2.5h8l4 4V21H6Zm8 0v4h4M9 11h6M9 15h6",
  calendar: "M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2Zm2-2v4m10-4v4M3 9h18M7 13h3m4 0h3m-10 4h3",
  sparkles: "m12 2 1.4 4.1L17.5 7.5l-4.1 1.4L12 13l-1.4-4.1-4.1-1.4 4.1-1.4Zm6 10 .8 2.2 2.2.8-2.2.8L18 18l-.8-2.2L15 15l2.2-.8ZM6 14l1.1 3 2.9 1.1-2.9 1L6 22l-1.1-2.9L2 18.1 4.9 17Z",
  clipboard: "M9 4h6m-7 0H5v18h14V4h-3m-8 0a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2H8Zm2 10 1.5 1.5L15 12",
  chart: "M4 21V10m5 11V4m6 17v-8m5 8V7",
  user: "M20 21a8 8 0 0 0-16 0m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  building: "M3 21h18M5 18V8l7-5 7 5v10M9 11h1m4 0h1m-6 4h1m4 0h1",
  users: "M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m7-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm13 10v-2a4 4 0 0 0-3-3.87m-2-12a4 4 0 0 1 0 7.75",
  graduation: "m2 9 10-5 10 5-10 5Zm4 2.2V17c3 2.3 9 2.3 12 0v-5.8M22 9v6",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Zm-3-10 2 2 4-4",
  search: "m21 21-4.4-4.4m2.4-5.1a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 13h4",
  arrow: "M5 12h14m-5-5 5 5-5 5",
  plus: "M12 5v14m-7-7h14",
  location: "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Zm-8 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  settings: "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7.4-3.5 2-1.5-2-3.5-2.5 1a8 8 0 0 0-2-1.2L14.5 4h-5L9 6.8A8 8 0 0 0 7 8L4.5 7l-2 3.5 2 1.5a8 8 0 0 0 0 2l-2 1.5 2 3.5L7 18a8 8 0 0 0 2 1.2l.5 2.8h5l.5-2.8a8 8 0 0 0 2-1.2l2.5 1 2-3.5-2-1.5a8 8 0 0 0 0-2Z",
  reports: "M4 20h16M7 17v-5m5 5V5m5 12V9",
};

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      viewBox="0 0 24 24"
      width={size}
    >
      <path
        d={iconPaths[name]}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function Brand({ inverse = false }: { inverse?: boolean }) {
  return (
    <div className={`brand ${inverse ? "brand-inverse" : ""}`}>
      <BrandLogo priority />
    </div>
  );
}

function LoginButton({ compact = false }: { compact?: boolean }) {
  return (
    <Link className={compact ? "button button-small" : "button"} href="/auth">
      Iniciar sesión
    </Link>
  );
}

function LandingPage() {
  return (
    <div className="landing-page">
      <header className="marketing-header">
        <a aria-label="RATIO, inicio" href="#inicio">
          <Brand />
        </a>
        <nav aria-label="Navegación principal">
          <a className="active" href="#inicio">Inicio</a>
          <a href="#producto">Producto</a>
          <a href="#modulos">Módulos</a>
          <a href="#comunidad">Instituciones</a>
          <a href="#contacto">Contacto</a>
        </nav>
        <LoginButton compact />
      </header>

      <main id="inicio">
        <section className="hero-section" id="producto">
          <div className="hero-copy">
            <span className="eyebrow">Plataforma de inteligencia académica</span>
            <h1>La plataforma de inteligencia académica para universidades modernas</h1>
            <p>
              Diseña currículo, planifica clases, genera recursos con IA, evalúa
              resultados de aprendizaje y toma decisiones basadas en datos desde
              una única plataforma.
            </p>
            <div className="hero-actions">
              <LoginButton />
              <a className="button button-secondary" href="#modulos">
                Ver plataforma <Icon name="arrow" size={17} />
              </a>
            </div>
            <div className="hero-proof">
              <span><strong>+50</strong> instituciones</span>
              <span><strong>+10.000</strong> docentes</span>
              <span><strong>+500.000</strong> estudiantes</span>
            </div>
          </div>
          <div className="hero-visual" aria-label="Vista de la plataforma RATIO">
            <div className="hero-glow" />
            <div className="board-frame">
              <Image
                alt="Ecosistema académico RATIO"
                fill
                priority
                sizes="(max-width: 900px) 92vw, 48vw"
                src={brandBoard}
              />
            </div>
            <div className="floating-note">
              <Icon name="sparkles" size={18} />
              <span>Conocimiento<br />que transforma</span>
            </div>
          </div>
        </section>

        <section className="modules-section" id="modulos">
          <div className="section-heading">
            <span className="eyebrow">Un ecosistema conectado</span>
            <h2>Todo el ciclo académico en un mismo lugar</h2>
            <p>Módulos especializados, una visión integrada.</p>
          </div>
          <div className="module-grid">
            {academicModules.map((module) => (
              <article className={`module-card tone-${module.tone}`} key={module.name}>
                <ModuleLogo className="landing-module-logo" module={module} />
                <p>{module.description}</p>
                <span className="round-link"><Icon name="arrow" size={16} /></span>
              </article>
            ))}
          </div>
        </section>

        <section className="community-section" id="comunidad">
          <div className="section-heading">
            <span className="eyebrow">Personas en el centro</span>
            <h2>Impulsamos a toda la comunidad académica</h2>
          </div>
          <div className="community-grid">
            {[
              ["Rectorías", "Decisiones estratégicas con datos confiables.", "building"],
              ["Decanaturas", "Seguimiento curricular y calidad académica.", "users"],
              ["Docentes", "Menos carga operativa, más tiempo para enseñar.", "graduation"],
              ["Estudiantes", "Mejores experiencias de aprendizaje.", "book"],
            ].map(([title, copy, icon]) => (
              <article key={title}>
                <Icon name={icon as IconName} size={29} />
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mission-section">
          <div>
            <span className="eyebrow eyebrow-light">Innovación con propósito</span>
            <h2>Universidades más fuertes para un mejor mañana</h2>
            <p>
              Transformamos la gestión académica en decisiones que generan futuro.
            </p>
            <div className="value-row">
              <span><Icon name="shield" /> Calidad y confianza</span>
              <span><Icon name="users" /> Personas en el centro</span>
              <span><Icon name="chart" /> Evidencia para decidir</span>
            </div>
          </div>
          <blockquote>
            “La tecnología al servicio de una educación más humana, relevante y
            transformadora.”
          </blockquote>
        </section>
      </main>

      <footer className="site-footer" id="contacto">
        <Brand />
        <div>
          <a href="#producto">Producto</a>
          <a href="#modulos">Módulos</a>
          <a href="#comunidad">Nosotros</a>
          <a href="mailto:contacto@ratio.edu.co">Contacto</a>
        </div>
        <p>© 2026 RATIO. Conocimiento que transforma.</p>
      </footer>
    </div>
  );
}

export default function Home() {
  return <LandingPage />;
}
