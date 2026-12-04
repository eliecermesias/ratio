import { useTranslations } from "next-intl";
import { MoodleInstanceForm } from "./moodle-instance-form";
import { MoodleInstitutionPicker } from "./moodle-institution-picker";
import { MoodleConnectForm } from "./moodle-connect-form";
import { MoodleDisconnectForm } from "./moodle-disconnect-form";
import { MoodleSyncForm } from "./moodle-sync-form";
import { MoodleCourseLinkForm } from "./moodle-course-link-form";
import { MoodleManagerAssignmentForm } from "./moodle-manager-assignment-form";

type MoodleCourseView = { id: number; name: string; canonicalUrl: string | null; remoteCode: string | null; isAvailable: boolean };
type MoodleConnectionView = { id: number; status: string; displayLabel: string | null; capabilities: unknown; courses: MoodleCourseView[] };
type MoodleInstanceView = { id: number; name: string; canonicalUrl: string; academicScope: string; authMode: string; status: string; capabilities: unknown; connection?: MoodleConnectionView };

export function MoodleSettings({ institutionName, selectedInstitutionId, instances, programs = [], unavailable = false, canManage = false, canAssignManager = false, managerCandidates = [], institutions = [] }: {
  institutionName?: string;
  selectedInstitutionId?: number;
  unavailable?: boolean;
  canManage?: boolean;
  institutions?: Array<{ id: number; officialName: string }>;
  programs?: Array<{ id: number; officialName: string; sniesCode: string; uniqueRegistration: string | null }>;
  canAssignManager?: boolean;
  managerCandidates?: Array<{ membershipId: number; userName: string; email: string | null; canManageMoodle: boolean }>;
  instances: MoodleInstanceView[];
}) {
  const t = useTranslations("Moodle");
  const scope = (value: string) => t(`scopes.${value}` as never);
  const state = (value: string) => t(`connectionStatuses.${value}` as never);
  if ((unavailable || !institutionName) && !canManage) return <section className="settings-availability" role="status"><strong>{t("noInstitutions")}</strong></section>;
  return <section className="settings-panel moodle-settings-panel">
    <h2>{t("platformsTitle")}</h2>
    <MoodleInstitutionPicker institutions={institutions} selectedId={selectedInstitutionId} />
    {instances.length ? <ul className="moodle-instance-list">{instances.map((instance) => {
      const connection = instance.connection;
      return <li key={instance.id}>
        <div><strong>{instance.name}</strong><span>{scope(instance.academicScope)}</span><code>{instance.canonicalUrl}</code><div className="moodle-capabilities">{Array.isArray(instance.capabilities) && instance.capabilities.length ? instance.capabilities.filter((capability): capability is string => typeof capability === "string").map((capability) => <span key={capability}>{t(`capabilities.${capability}` as never)}</span>) : <span>{t("noCapabilitiesDetected")}</span>}</div></div>
        <a href={instance.canonicalUrl} rel="noreferrer" target="_blank">{t("open")}</a>
        {connection ? <>
          <small>{t("yourConnection", { status: state(connection.status) })}{connection.displayLabel ? ` · ${connection.displayLabel}` : ""}</small>
          <MoodleDisconnectForm connectionId={connection.id} />
          {Array.isArray(connection.capabilities) && connection.capabilities.includes("listCourses") ? <MoodleSyncForm connectionId={connection.id} /> : <small>{t("noCourseCapability")}</small>}
          {connection.courses.length ? <ul className="moodle-course-list">{connection.courses.map((course) => <li key={course.id}>
            {course.canonicalUrl ? <a href={course.canonicalUrl} target="_blank" rel="noreferrer">{course.name}</a> : course.name}
            <span>{course.isAvailable ? t("courseAvailable") : t("courseUnavailable")}</span>
            {course.isAvailable ? <MoodleCourseLinkForm connectionId={connection.id} courseId={course.id} programs={programs} remoteCode={course.remoteCode} /> : null}
          </li>)}</ul> : <p>{t("noCourses")}</p>}
        </> : instance.authMode === "WEB_SERVICE" && selectedInstitutionId ? <MoodleConnectForm institutionId={selectedInstitutionId} instanceId={instance.id} /> : <small>{t("connectionUnavailable")}</small>}
      </li>;
    })}</ul> : !canManage ? <div className="settings-availability" role="status"><strong>{t("notConfigured")}</strong></div> : null}
    {canManage && institutions.length ? <MoodleInstanceForm institutions={institutions} /> : canManage ? <p className="settings-availability">{t("noAssociatedInstitutions")}</p> : null}
    {canAssignManager ? <MoodleManagerAssignmentForm members={managerCandidates ?? []} /> : null}
  </section>;
}
