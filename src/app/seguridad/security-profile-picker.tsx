"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { syncSecurityProfilesAction } from "./actions";
import { notifyTableError, notifyTableSaved } from "@/components/sweet-alert-feedback";

type PickerProfile = { id: number; name: string; nonTeaching: boolean };

export function SecurityProfilePicker({
  institutionId,
  userId,
  profiles,
  currentProfileIds,
  hasActiveNonTeaching,
  disabled = false,
}: {
  institutionId: number;
  userId: number;
  profiles: PickerProfile[];
  currentProfileIds: number[];
  hasActiveNonTeaching: boolean;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  const submit = async (form: FormData) => {
    if (saving) return;
    setSaving(true);
    try {
      const result = await syncSecurityProfilesAction(form);
      if (!result.ok) {
        await notifyTableError(result.error);
        return;
      }
      await notifyTableSaved("Perfiles actualizados");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };
  return (
    <form
      className="security-inline-assignment"
      onSubmit={(event) => {
        event.preventDefault();
        void submit(new FormData(event.currentTarget));
      }}
    >
      <input type="hidden" name="institutionId" value={institutionId} />
      <input type="hidden" name="userId" value={userId} />
      <details
        className="security-profile-picker"
        open={open}
        onToggle={(event) => setOpen(event.currentTarget.open)}
      >
        <summary aria-disabled={disabled}>Seleccionar perfiles</summary>
        <div className="security-profile-picker-options">
          {profiles.map((profile) => (
            <label key={profile.id}>
              <input
                type="checkbox"
                name="profileId"
                value={profile.id}
                defaultChecked={currentProfileIds.includes(profile.id)}
                  disabled={
                  disabled || saving ||
                  (profile.nonTeaching &&
                  hasActiveNonTeaching &&
                  !currentProfileIds.includes(profile.id))
                }
                onChange={(event) => {
                  const form = event.currentTarget.form;
                  if (!form) return;
                  if (
                    form.querySelectorAll('input[name="profileId"]:checked')
                      .length >= 2
                  )
                    setOpen(false);
                  form.requestSubmit();
                }}
              />
              <span>
                {profile.name}
                <small>
                  {profile.nonTeaching ? "Perfil de cargo" : "Perfil docente"}
                </small>
              </span>
            </label>
          ))}
        </div>
      </details>
    </form>
  );
}
