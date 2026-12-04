import { useTranslations } from "next-intl";
import { updateMoodleManagerAccess } from "./moodle-actions";

export function MoodleManagerAssignmentForm({ members }: { members: Array<{ membershipId: number; userName: string; email: string | null; canManageMoodle: boolean }> }) {
  const t = useTranslations("Moodle");
  return <section className="moodle-manager-list"><h3>{t("managerAccessTitle")}</h3><p>{t("managerAccessDescription")}</p>
    {members.length ? members.map((member) => <form action={updateMoodleManagerAccess} key={member.membershipId}>
      <input type="hidden" name="membershipId" value={member.membershipId} />
      <span>{member.userName}{member.email ? ` · ${member.email}` : ""}</span>
      <select name="enabled" defaultValue={String(member.canManageMoodle)} aria-label={t("managerAccessTitle")}>
        <option value="false">{t("managerDisabled")}</option><option value="true">{t("managerEnabled")}</option>
      </select>
      <button type="submit">{t("saveManagerAccess")}</button>
    </form>) : <p>{t("noManagerCandidates")}</p>}
  </section>;
}
