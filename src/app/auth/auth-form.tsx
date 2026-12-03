"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import { BrandLogo } from "@/components/brand-logo";
import Link from "next/link";

import {
  githubLoginAction,
  googleLoginAction,
  loginAction,
  microsoftLoginAction,
  registerAction,
  type AuthFormState,
} from "./actions";

const initialState: AuthFormState = {};

function FormError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <p aria-live="polite" className="auth-form-error" role="alert">
      <span aria-hidden="true">!</span> {message}
    </p>
  );
}

function SubmitButton({
  pending,
  children,
  tabIndex,
}: {
  pending: boolean;
  children: React.ReactNode;
  tabIndex: number;
}) {
  return (
    <button className="auth-submit" disabled={pending} tabIndex={tabIndex} type="submit">
      {pending ? <span className="auth-spinner" /> : null}
      {pending ? "Procesando..." : children}
    </button>
  );
}

export function AuthForm({ githubEnabled, googleEnabled, microsoftEnabled }: { githubEnabled: boolean; googleEnabled: boolean; microsoftEnabled: boolean }) {
  const [isRegister, setIsRegister] = useState(false);
  const loginEmailRef = useRef<HTMLInputElement>(null);
  const registerNameRef = useRef<HTMLInputElement>(null);
  const [loginState, loginFormAction, loginPending] = useActionState(
    loginAction,
    initialState,
  );
  const [registerState, registerFormAction, registerPending] = useActionState(
    registerAction,
    initialState,
  );

  useEffect(() => {
    const focusTimer = window.setTimeout(() => {
      if (isRegister) {
        registerNameRef.current?.focus();
      } else {
        loginEmailRef.current?.focus();
      }
    }, 420);

    return () => window.clearTimeout(focusTimer);
  }, [isRegister]);

  return (
    <div className="auth-scene">
      <div className={`auth-flip-card ${isRegister ? "is-flipped" : ""}`}>
        <section
          aria-hidden={isRegister}
          className="auth-card-face auth-card-front"
          inert={isRegister}
        >
          <div className="auth-card-content">
            <BrandLogo className="auth-mobile-brand" priority />
            <p className="auth-kicker">Bienvenido a RATIO</p>
            <h1>Iniciar sesión</h1>
            <p className="auth-subtitle">Accede a tu espacio académico con tus credenciales.</p>

            <form action={loginFormAction} className="auth-fields">
              <label htmlFor="login-email">Correo electrónico</label>
              <input
                autoComplete="email"
                id="login-email"
                name="email"
                placeholder="tu@universidad.edu.co"
                ref={loginEmailRef}
                required
                tabIndex={isRegister ? -1 : 0}
                type="email"
              />
              <div className="auth-label-row">
                <label htmlFor="login-password">Contraseña</label>
                <span>Acceso seguro</span>
              </div>
              <input
                autoComplete="current-password"
                id="login-password"
                minLength={8}
                name="password"
                placeholder="••••••••"
                required
                tabIndex={isRegister ? -1 : 0}
                type="password"
              />
              <FormError message={loginState.error} />
              <Link className="auth-forgot-password" href="/auth/recover">¿Olvidaste tu contraseña?</Link>
              <SubmitButton pending={loginPending} tabIndex={isRegister ? -1 : 0}>
                Iniciar sesión
              </SubmitButton>
            </form>

            {githubEnabled || googleEnabled || microsoftEnabled ? (
              <>
                <div className="auth-divider"><span>o continúa con</span></div>
                {googleEnabled ? <form action={googleLoginAction}>
                  <button className="auth-social" tabIndex={isRegister ? -1 : 0} type="submit">Continuar con Google</button>
                </form> : null}
                {microsoftEnabled ? <form action={microsoftLoginAction}>
                  <button className="auth-social" tabIndex={isRegister ? -1 : 0} type="submit">Continuar con Microsoft</button>
                </form> : null}
                {githubEnabled ? <form action={githubLoginAction}>
                  <button className="auth-social" tabIndex={isRegister ? -1 : 0} type="submit">
                    <svg aria-hidden="true" viewBox="0 0 24 24">
                      <path d="M12 .7a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.2.8-.6v-2.2c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.7-1.3-1.7-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.6.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.5.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.5 5.7.4.4.8 1.1.8 2.2v3.3c0 .4.2.7.8.6A11.5 11.5 0 0 0 12 .7Z" />
                    </svg>
                    Continuar con GitHub
                  </button>
                </form> : null}
              </>
            ) : null}

            <p className="auth-switch-text">
              ¿No tienes cuenta?{" "}
              <button onClick={() => setIsRegister(true)} tabIndex={isRegister ? -1 : 0} type="button">
                Regístrate
              </button>
            </p>
          </div>
        </section>

        <section
          aria-hidden={!isRegister}
          className="auth-card-face auth-card-back"
          inert={!isRegister}
        >
          <div className="auth-card-content">
            <BrandLogo className="auth-mobile-brand" />
            <p className="auth-kicker">Únete a RATIO</p>
            <h1>Crear cuenta</h1>
            <p className="auth-subtitle">Comienza a transformar tu gestión académica.</p>

            <form action={registerFormAction} className="auth-fields">
              <label htmlFor="register-name">Nombre completo</label>
              <input
                autoComplete="name"
                id="register-name"
                maxLength={80}
                minLength={2}
                name="name"
                placeholder="Tu nombre"
                ref={registerNameRef}
                required
                tabIndex={isRegister ? 0 : -1}
              />
              <label htmlFor="register-email">Correo electrónico</label>
              <input
                autoComplete="email"
                id="register-email"
                name="email"
                placeholder="tu@universidad.edu.co"
                required
                tabIndex={isRegister ? 0 : -1}
                type="email"
              />
              <div className="auth-password-grid">
                <div>
                  <label htmlFor="register-password">Contraseña</label>
                  <input
                    autoComplete="new-password"
                    id="register-password"
                    maxLength={128}
                    minLength={8}
                    name="password"
                    placeholder="Mínimo 8 caracteres"
                    required
                    tabIndex={isRegister ? 0 : -1}
                    type="password"
                  />
                </div>
                <div>
                  <label htmlFor="register-confirmation">Confirmar</label>
                  <input
                    autoComplete="new-password"
                    id="register-confirmation"
                    maxLength={128}
                    minLength={8}
                    name="passwordConfirmation"
                    placeholder="Repite la contraseña"
                    required
                    tabIndex={isRegister ? 0 : -1}
                    type="password"
                  />
                </div>
              </div>
              <FormError message={registerState.error} />
              <SubmitButton pending={registerPending} tabIndex={isRegister ? 0 : -1}>
                Crear mi cuenta
              </SubmitButton>
            </form>

            <p className="auth-terms">
              Al registrarte aceptas los términos de uso y la política de privacidad.
            </p>
            <p className="auth-switch-text">
              ¿Ya tienes cuenta?{" "}
              <button onClick={() => setIsRegister(false)} tabIndex={isRegister ? 0 : -1} type="button">
                Inicia sesión
              </button>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
