"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { setAiProviderAvailability, type AiProviderActionState } from "./ai-provider-actions";
import { connectAiApiKey, revokeAiConnection, saveAiSelection, type AiConnectionActionState } from "./ai-connection-actions";

const emptyProvider: AiProviderActionState = {};
const emptyConnection: AiConnectionActionState = {};

function ApiKeyConnectionForm({ kind, displayName, existing, onClose }: { kind: string; displayName: string; existing?: { id: number }; onClose: () => void }) {
  const t = useTranslations("Ai");
  const [state, action, pending] = useActionState(connectAiApiKey, emptyConnection);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) { form.current?.reset(); onClose(); } }, [state.ok, onClose]);
  return <form action={action} ref={form} className="ai-connect-form">
    <input type="hidden" name="kind" value={kind} />
    <label htmlFor={`api-key-${kind}`}>{existing ? t("replace") : t("connect", { provider: displayName })}</label>
    <input id={`api-key-${kind}`} name="apiKey" type="password" aria-label={t("apiKey")} autoComplete="new-password" minLength={8} maxLength={4096} required />
    <div className="ai-edit-actions"><button className="settings-primary-button" disabled={pending} type="submit">{pending ? t("saving") : t("testConnect")}</button><button className="settings-secondary-button" type="button" onClick={onClose}>{t("cancel")}</button></div>
    {state.error ? <p role="alert">{t(state.error as never)}</p> : null}{state.ok ? <p role="status">{t(state.ok as never)}</p> : null}
  </form>;
}

function ConnectionRow({ provider, connection, isAdmin, copilotPreviewEnabled, adminAction, adminPending }: {
  provider: { kind: string; displayName: string; enabled: boolean; supportedAuthMethods: string[]; implemented: boolean; managedConfigured?: boolean };
  connection?: { id: number; status: string; providerKind: string; displayName: string; authMethod: string };
  isAdmin: boolean;
  copilotPreviewEnabled: boolean;
  adminAction: (formData: FormData) => void;
  adminPending: boolean;
}) {
  const t = useTranslations("Ai");
  const [editing, setEditing] = useState(false);
  const [removeState, removeAction, removePending] = useActionState(revokeAiConnection, emptyConnection);
  const canUseKey = provider.enabled && provider.implemented && provider.supportedAuthMethods.includes("API_KEY");
  const isLocalFallback = provider.kind === "OLLAMA_LOCAL";
  const isManagedOnline = provider.kind === "RATIO_MANAGED";
  const canUseCopilot = provider.kind === "MICROSOFT_COPILOT" && provider.enabled && copilotPreviewEnabled;
  const authLabel = isManagedOnline ? t("managedByRatio") : connection?.authMethod === "OAUTH_DELEGATED" ? t("authenticationMethods.OAUTH_DELEGATED") : connection?.authMethod === "API_KEY" ? t("authenticationMethods.API_KEY") : isLocalFallback ? t("authenticationMethods.LOCAL") : provider.supportedAuthMethods.includes("API_KEY") ? t("authenticationMethods.API_KEY") : provider.supportedAuthMethods.includes("OAUTH_DELEGATED") ? t("authenticationMethods.OAUTH_DELEGATED") : t("noMethod");
  const statusLabel = isManagedOnline ? provider.enabled && provider.managedConfigured ? t("managedOnline") : provider.enabled ? t("managedNotConfigured") : t("disabled") : connection ? t(`connectionStatuses.${connection.status}` as never) : isLocalFallback && provider.enabled ? t("localFallback") : provider.enabled ? t("notConnected") : t("disabled");
  return <>
    <tr>
      <th scope="row">{provider.displayName}</th>
      <td data-label="Estado"><span className={`ai-status-pill ${connection?.status === "AVAILABLE" ? "is-enabled" : ""}`}>{statusLabel}</span></td>
      <td data-label="Autenticación">{authLabel}</td>
      <td data-label="Acciones" className="ai-table-actions">
        {canUseKey ? <button className="settings-secondary-button" type="button" onClick={() => setEditing((open) => !open)}>{connection ? t("update") : t("connectAction")}</button> : null}
        {canUseCopilot ? <a className="settings-secondary-button" href="/api/ai/copilot/connect">{connection ? t("reconnect") : t("connectAction")}</a> : null}
        {connection ? <form action={removeAction}><input type="hidden" name="connectionId" value={connection.id} /><button className="settings-danger-button" type="submit" disabled={removePending}>{removePending ? t("saving") : t("remove")}</button>{removeState.error ? <span role="alert">{t(removeState.error as never)}</span> : null}{removeState.ok ? <span role="status">{t(removeState.ok as never)}</span> : null}</form> : null}
        {isAdmin ? <form action={adminAction}><input type="hidden" name="kind" value={provider.kind} /><input type="hidden" name="enabled" value={provider.enabled ? "false" : "true"} /><button className="settings-tertiary-button" disabled={adminPending || (!provider.enabled && !provider.implemented) || (!provider.enabled && provider.kind === "MICROSOFT_COPILOT" && !copilotPreviewEnabled)} type="submit">{provider.enabled ? t("disable") : provider.implemented ? t("enable") : t("waitingAdapter")}</button></form> : null}
      </td>
    </tr>
    {editing && canUseKey ? <tr className="ai-editor-row"><td colSpan={4}><ApiKeyConnectionForm kind={provider.kind} displayName={provider.displayName} existing={connection} onClose={() => setEditing(false)} /></td></tr> : null}
    {provider.kind === "MICROSOFT_COPILOT" ? <tr className="ai-copilot-row"><td colSpan={4}><details className="ai-provider-notice"><summary>{t("microsoftNote")}</summary><p>{t("copilotPreviewWarning")}</p><p>{t("copilotPreviewLimit")}</p></details>{!copilotPreviewEnabled ? <small>{t("copilotPreviewDisabled")}</small> : null}</td></tr> : null}
    {isLocalFallback ? <tr className="ai-copilot-row"><td colSpan={4}><p className="ai-provider-notice">{t("localFallbackNote")}</p></td></tr> : null}
    {isManagedOnline ? <tr className="ai-copilot-row"><td colSpan={4}><p className="ai-provider-notice">{t("managedOnlineNote")}</p></td></tr> : null}
  </>;
}

export function AiProviderCatalog({ providers, isAdmin, connections = [], selection, copilotPreviewEnabled, copilotStatus }: {
  providers: Array<{ kind: string; displayName: string; enabled: boolean; supportedAuthMethods: string[]; implemented: boolean; managedConfigured?: boolean }>;
  isAdmin: boolean;
  connections?: Array<{ id: number; status: string; providerKind: string; displayName: string; authMethod: string }>;
  selection?: { defaultConnectionId: number | null; fallbackConnectionId: number | null };
  copilotPreviewEnabled: boolean;
  copilotStatus?: string;
}) {
  const t = useTranslations("Ai");
  const [state, action, pending] = useActionState(setAiProviderAvailability, emptyProvider);
  const [selectionState, selectionAction, selectionPending] = useActionState(saveAiSelection, emptyConnection);
  return <section className="settings-panel ai-settings-panel"><h2>{t("catalogTitle")}</h2><p className="settings-summary">{t("catalogDescription")}</p><p className="ai-api-note">{t("apiSubscriptionNote")}</p>
    {state.error ? <p role="alert">{t(state.error as never)}</p> : null}{state.ok ? <p role="status">{t(state.ok as never)}</p> : null}
    {copilotStatus ? <p role="status">{t(copilotStatus as never)}</p> : null}
    <div className="ai-table-wrap"><table className="ai-connections-table"><thead><tr><th>{t("providerColumn")}</th><th>{t("statusColumn")}</th><th>{t("authenticationColumn")}</th><th>{t("actionsColumn")}</th></tr></thead><tbody>{providers.map((provider) => <ConnectionRow key={provider.kind} provider={provider} connection={connections.find((item) => item.providerKind === provider.kind)} isAdmin={isAdmin} copilotPreviewEnabled={copilotPreviewEnabled} adminAction={action} adminPending={pending} />)}</tbody></table></div>
    <form action={selectionAction} className="ai-selection-form">
      <label>{t("defaultProvider")}<select name="defaultConnectionId" defaultValue={selection?.defaultConnectionId ?? ""}><option value="">{t("noneSelected")}</option>{connections.filter((item) => item.status === "AVAILABLE").map((item) => <option value={item.id} key={item.id}>{item.displayName}</option>)}</select></label>
      <label>{t("fallbackProvider")}<select name="fallbackConnectionId" defaultValue={selection?.fallbackConnectionId ?? ""}><option value="">{t("noneSelected")}</option>{connections.filter((item) => item.status === "AVAILABLE").map((item) => <option value={item.id} key={item.id}>{item.displayName}</option>)}</select></label>
      <button className="settings-primary-button" type="submit" disabled={selectionPending}>{selectionPending ? t("saving") : t("saveSelection")}</button>
      {selectionState.error ? <p role="alert">{t(selectionState.error as never)}</p> : null}{selectionState.ok ? <p role="status">{t(selectionState.ok as never)}</p> : null}
    </form>
  </section>;
}
