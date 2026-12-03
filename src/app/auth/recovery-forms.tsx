"use client";

import { useActionState } from "react";
import { requestPasswordRecovery, resetLocalPassword, type RecoveryState } from "./recovery-actions";

const empty: RecoveryState = {};

export function RecoveryRequestForm() {
  const [state, action, pending] = useActionState(requestPasswordRecovery, empty);
  return <form action={action} className="auth-fields"><label htmlFor="recovery-email">Correo electrónico</label><input id="recovery-email" autoComplete="email" name="email" type="email" required />{state.message ? <p role="status">{state.message}</p> : null}<button className="auth-submit" disabled={pending} type="submit">Enviar instrucciones</button></form>;
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetLocalPassword, empty);
  return <form action={action} className="auth-fields"><input type="hidden" name="token" value={token} /><label htmlFor="new-password">Nueva contraseña</label><input id="new-password" autoComplete="new-password" name="password" minLength={8} maxLength={128} type="password" required />{state.error ? <p role="alert">{state.error}</p> : null}<button className="auth-submit" disabled={pending} type="submit">Guardar contraseña</button></form>;
}
