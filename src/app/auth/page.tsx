import { redirect } from "next/navigation";
import Link from "next/link";

import { auth } from "@/auth";
import { BrandLogo } from "@/components/brand-logo";

import { AuthForm } from "./auth-form";

function AuthBrand() {
  return (
    <Link aria-label="Volver al inicio de RATIO" className="auth-brand" href="/">
      <BrandLogo priority />
    </Link>
  );
}

export default async function AuthPage() {
  const session = await auth();

  if (session?.user) {
    redirect("/seleccionar-ies");
  }

  const githubEnabled = Boolean(
    process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET,
  );
  const googleEnabled = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
  const microsoftEnabled = Boolean(process.env.AUTH_MICROSOFT_ENTRA_ID_ID && process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET);

  return (
    <main className="auth-page">
      <section className="auth-showcase">
        <AuthBrand />
        <div className="auth-showcase-copy">
          <span className="auth-showcase-badge">Conocimiento que transforma</span>
          <h2>Una plataforma.<br />Infinitas posibilidades.</h2>
          <p>
            Diseña, planifica, evalúa y mejora el aprendizaje con inteligencia académica.
          </p>
        </div>
        <div className="auth-orbit" aria-hidden="true">
          <span /><span /><span />
          <strong>R</strong>
        </div>
        <div className="auth-values">
          <span><b>✓</b> Innovación</span>
          <span><b>✓</b> Calidad</span>
          <span><b>✓</b> Comunidad</span>
        </div>
      </section>

      <section className="auth-form-panel">
        <Link className="auth-back" href="/">← Volver al inicio</Link>
        <AuthForm githubEnabled={githubEnabled} googleEnabled={googleEnabled} microsoftEnabled={microsoftEnabled} />
        <p className="auth-support">¿Necesitas ayuda? <a href="mailto:soporte@ratio.edu.co">Contacta a soporte</a></p>
      </section>
    </main>
  );
}
