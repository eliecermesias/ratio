import { useTranslations } from "next-intl";
import { MoodleInstanceForm } from "./moodle-instance-form";
import { MoodleInstitutionPicker } from "./moodle-institution-picker";

export function MoodleSettings({ institutionName, selectedInstitutionId, instances, unavailable = false, canManage = false, institutions = [] }: {
  institutionName?: string;
  selectedInstitutionId?: number;
  unavailable?: boolean;
  canManage?: boolean;
  institutions?: Array<{ id: number; officialName: string }>;
  instances: Array<{ id: number; name: string; canonicalUrl: string; academicScope: string; status: string; connectionStatus?: string }>;
}) {
  const t = useTranslations("Moodle");
  const scope = (value: string) => t(`scopes.${value}` as never);
  const state = (value: string, group: "instanceStatuses" | "connectionStatuses") => t(`${group}.${value}` as never);
  if (unavailable && !canManage) return <section className="settings-availability" role="status"><strong>{t("noInstitutions")}</strong></section>;
  if (!institutionName && !canManage) return <section className="settings-availability" role="status"><strong>{t("noInstitutions")}</strong></section>;
  return <section className="settings-panel moodle-settings-panel"><h2>{t("platformsTitle")}</h2><MoodleInstitutionPicker institutions={institutions} selectedId={selectedInstitutionId} />
    {instances.length ? <ul className="moodle-instance-list">{instances.map((instance) => <li key={instance.id}><div><strong>{instance.name}</strong><span>{scope(instance.academicScope)}</span><code>{instance.canonicalUrl}</code></div><a href={instance.canonicalUrl} rel="noreferrer" target="_blank">{t("open")}</a>{instance.connectionStatus ? <small>{t("yourConnection", { status: state(instance.connectionStatus, "connectionStatuses") })}</small> : null}</li>)}</ul> : !canManage ? <div className="settings-availability" role="status"><strong>{t("notConfigured")}</strong></div> : null}
    {canManage && institutions.length ? <MoodleInstanceForm institutions={institutions} /> : canManage ? <p className="settings-availability">{t("noAssociatedInstitutions")}</p> : null}
  </section>;
}
