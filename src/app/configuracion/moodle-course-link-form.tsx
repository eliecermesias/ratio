"use client";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { findUniqueProgramCodeMatch } from "@/lib/moodle/course-matching";
import { linkMyMoodleCourse, type MoodleActionState } from "./moodle-actions";
export function MoodleCourseLinkForm({ connectionId, courseId, remoteCode, programs }: { connectionId: number; courseId: number; remoteCode: string | null; programs: Array<{ id: number; officialName: string; sniesCode: string; uniqueRegistration: string | null }> }) {
  const t = useTranslations("Moodle");
  const [state, action, pending] = useActionState(linkMyMoodleCourse, {} satisfies MoodleActionState);
  const match = findUniqueProgramCodeMatch(remoteCode, programs);
  if (!programs.length) return <small>{t("noPrograms")}</small>;
  return <form action={action} className="moodle-course-link-form"><input type="hidden" name="connectionId" value={connectionId} /><input type="hidden" name="courseId" value={courseId} /><label>{t("linkProgram")}<select name="programId" defaultValue={match.programId ?? ""} required><option value="" disabled>{t("chooseProgram")}</option>{programs.map((program) => <option key={program.id} value={program.id}>{program.officialName}</option>)}</select></label>{match.status === "MATCH" ? <small>{t("codeMatchSuggested")}</small> : match.status === "AMBIGUOUS" ? <small>{t("codeMatchAmbiguous")}</small> : null}<button type="submit" disabled={pending}>{t("linkCourse")}</button>{state.error ? <span role="alert">{t(state.error as never)}</span> : null}{state.ok ? <span role="status">{t(state.ok as never)}</span> : null}</form>;
}
