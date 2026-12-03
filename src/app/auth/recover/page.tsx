import Link from "next/link";
import { RecoveryRequestForm } from "../recovery-forms";

export default function RecoverAccountPage() {
  return <main className="auth-page"><section className="auth-form-panel"><Link className="auth-back" href="/auth">← Volver al inicio de sesión</Link><h1>Recuperar acceso</h1><p>Te enviaremos instrucciones si existe una cuenta con contraseña local para ese correo.</p><RecoveryRequestForm /></section></main>;
}
