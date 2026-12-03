"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

export function MoodleInstitutionPicker({ institutions, selectedId }: { institutions: Array<{ id: number; officialName: string }>; selectedId?: number }) {
  const router = useRouter();
  const t = useTranslations("Moodle");
  if (institutions.length < 2) return null;
  return <label className="moodle-institution-picker">{t("institution")}<select value={selectedId ?? institutions[0].id} onChange={(event) => router.push(`/configuracion/moodle-integraciones?institution=${encodeURIComponent(event.currentTarget.value)}`)}>{institutions.map((institution) => <option value={institution.id} key={institution.id}>{institution.officialName}</option>)}</select></label>;
}
