"use client";

import { useActionState } from "react";
import { chooseFederatedAccountMode, type FederatedOnboardingState } from "./actions";

const initialState: FederatedOnboardingState = {};

export function FederatedOnboardingForm({ corporateInstitutionName }: { corporateInstitutionName?: string }) {
  const [state, action, pending] = useActionState(chooseFederatedAccountMode, initialState);
  return (
    <form action={action} className="auth-fields">
      <p>La cuenta individual permite vincular varias IES. La cuenta corporativa queda limitada a una IES asociada a tu correo institucional.</p>
      {corporateInstitutionName ? <p>IES disponible: <strong>{corporateInstitutionName}</strong></p> : <p>No encontramos una asociación corporativa automática para este correo; puedes continuar como cuenta individual o solicitar revisión.</p>}
      {state.error ? <p aria-live="polite" className="auth-form-error" role="alert">{state.error}</p> : null}
      <button className="auth-submit" disabled={pending} name="mode" type="submit" value="INDIVIDUAL">Usar cuenta individual</button>
      <button className="auth-social" disabled={pending || !corporateInstitutionName} name="mode" type="submit" value="CORPORATE">Usar cuenta corporativa</button>
    </form>
  );
}
