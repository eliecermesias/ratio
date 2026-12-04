"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { disconnectMoodle, type MoodleActionState } from "./moodle-actions";

export function MoodleDisconnectForm({ connectionId }: { connectionId: number }) {
  const t = useTranslations("Moodle");
  const [state, action, pending] = useActionState(disconnectMoodle, {} satisfies MoodleActionState);
  return <form action={action} className="moodle-disconnect-form"><input type="hidden" name="connectionId" value={connectionId} /><button type="submit" disabled={pending}>{t(pending ? "disconnecting" : "disconnect")}</button>{state.error ? <span role="alert">{t(state.error as never)}</span> : null}</form>;
}
