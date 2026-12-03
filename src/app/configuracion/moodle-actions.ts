"use server";

import { revalidatePath } from "next/cache";
import { MoodleAcademicScope, MoodleInstanceStatus } from "@/generated/prisma/enums";
import { requireSuperadmin } from "@/lib/catalog/access";
import { prisma } from "@/lib/prisma";

export type MoodleActionState = { error?: string; ok?: string };

export async function addMoodleInstance(_state: MoodleActionState, formData: FormData): Promise<MoodleActionState> {
  const actorId = await requireSuperadmin();
  const institutionId = Number(formData.get("institutionId"));
  const name = String(formData.get("name") ?? "").trim();
  const rawUrl = String(formData.get("canonicalUrl") ?? "").trim();
  const academicScope = String(formData.get("academicScope") ?? "");
  if (!Number.isInteger(institutionId) || institutionId <= 0 || name.length < 2 || name.length > 100 || !Object.values(MoodleAcademicScope).includes(academicScope as MoodleAcademicScope)) return { error: "invalidInput" };
  const allowed = await prisma.user.findUnique({ where: { id: actorId }, select: { accountMode: true, corporateInstitutionId: true, institutionMemberships: { where: { institutionId, isActive: true, isArchived: false, institution: { isEnabled: true, officialStatus: "ACTIVE" } }, select: { id: true } }, corporateInstitution: { select: { isEnabled: true, officialStatus: true } } } });
  const isCorporateAssignment = allowed?.accountMode === "CORPORATE" && allowed.corporateInstitutionId === institutionId && allowed.corporateInstitution?.isEnabled && allowed.corporateInstitution.officialStatus === "ACTIVE";
  if (!allowed?.institutionMemberships.length && !isCorporateAssignment) return { error: "institutionRequired" };
  let url: URL;
  try { url = new URL(rawUrl); } catch { return { error: "invalidUrl" }; }
  if (url.protocol !== "https:" || url.username || url.password || url.hash) return { error: "invalidUrl" };
  url.pathname = url.pathname.replace(/\/+$/, "") || "/";
  url.search = "";
  try {
    await prisma.$transaction(async (tx) => {
      const instance = await tx.moodleInstance.create({ data: { institutionId, name, canonicalUrl: url.toString().replace(/\/$/, ""), academicScope: academicScope as MoodleAcademicScope, status: MoodleInstanceStatus.ENABLED } });
      await tx.auditEvent.create({ data: { actorId, institutionId, action: "MOODLE_INSTANCE_REGISTERED", resourceType: "MoodleInstance", resourceId: String(instance.id), result: "SUCCESS", changes: { name, canonicalUrl: instance.canonicalUrl, academicScope } } });
    });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return { error: "duplicateUrl" };
    return { error: "saveFailed" };
  }
  revalidatePath("/configuracion/moodle-integraciones");
  return { ok: "instanceAdded" };
}
