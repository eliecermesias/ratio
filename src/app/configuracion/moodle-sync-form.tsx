"use client";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { syncMyMoodleCourses, type MoodleActionState } from "./moodle-actions";
export function MoodleSyncForm({ connectionId }: { connectionId: number }) {
  const t = useTranslations("Moodle");
  const [state, action, pending] = useActionState(syncMyMoodleCourses, {} satisfies MoodleActionState);
  return <form action={action} className="moodle-sync-form"><input type="hidden" name="connectionId" value={connectionId} /><button className="settings-primary-button" type="submit" disabled={pending}>{pending ? t("syncing") : t("syncCourses")}</button>{state.error ? <span role="alert">{t(state.error as never)}</span> : null}{state.ok ? <span role="status">{t(state.ok as never)}</span> : null}</form>;
}
