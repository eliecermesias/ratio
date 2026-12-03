import Link from "next/link";
import { ResetPasswordForm } from "../recovery-forms";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return <main className="auth-page"><section className="auth-form-panel"><Link className="auth-back" href="/auth">← Volver al inicio de sesión</Link><h1>Crear contraseña nueva</h1>{token ? <ResetPasswordForm token={token} /> : <p role="alert">El enlace no contiene un token de recuperación válido.</p>}</section></main>;
}
