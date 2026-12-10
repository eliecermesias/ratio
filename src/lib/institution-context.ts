import { prisma } from "@/lib/prisma";
import { isPlatformOperator } from "@/lib/catalog/access";
import { revalidatePath } from "next/cache";

export async function getSelectableInstitutions(userId: number) {
  const platformOperator = await isPlatformOperator(userId);
  if (platformOperator) return prisma.institution.findMany({ where: { isEnabled: true, officialStatus: "ACTIVE" }, orderBy: { officialName: "asc" }, select: { id: true, officialName: true, shortName: true, normalizedName: true, municipalityName: true, departmentName: true, sniesCode: true } });
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { accountMode: true, corporateInstitutionId: true } });
  if (user?.accountMode === "CORPORATE" && user.corporateInstitutionId) return prisma.institution.findMany({ where: { id: user.corporateInstitutionId, isEnabled: true, officialStatus: "ACTIVE" }, select: { id: true, officialName: true, shortName: true, normalizedName: true, municipalityName: true, departmentName: true, sniesCode: true } });
  return prisma.institution.findMany({ where: { isEnabled: true, officialStatus: "ACTIVE", memberships: { some: { userId, isActive: true, isArchived: false } } }, orderBy: { officialName: "asc" }, select: { id: true, officialName: true, shortName: true, normalizedName: true, municipalityName: true, departmentName: true, sniesCode: true } });
}

export async function setActiveInstitution(userId: number, institutionId: number) {
  const institutions = await getSelectableInstitutions(userId);
  const institution = institutions.find((item) => item.id === institutionId);
  if (!institution) throw new Error("La IES seleccionada no está disponible para tu cuenta.");
  const previous = await prisma.userActiveContext.findUnique({ where: { userId }, select: { activeInstitutionId: true } });
  await prisma.$transaction(async (tx) => {
    await tx.userActiveContext.upsert({ where: { userId }, update: { activeInstitutionId: institutionId }, create: { userId, activeInstitutionId: institutionId } });
    await tx.auditEvent.create({ data: { actorId: userId, institutionId, action: "INSTITUTION_CONTEXT_SELECTED", resourceType: "UserActiveContext", resourceId: String(userId), result: "SUCCESS", changes: { previousInstitutionId: previous?.activeInstitutionId ?? null, institutionId, derivedContextInvalidated: true } } });
  });
  revalidatePath("/dashboard");
  revalidatePath("/curricia");
  revalidatePath("/seguridad");
  return institution;
}
