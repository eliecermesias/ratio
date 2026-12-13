import { prisma } from "@/lib/prisma";
import { isPlatformOperator } from "@/lib/catalog/access";
import { revalidatePath } from "next/cache";

type InstitutionLookupOptions = { query?: string; take?: number };

const institutionSelect = {
  id: true,
  officialName: true,
  shortName: true,
  normalizedName: true,
  municipalityName: true,
  departmentName: true,
  sniesCode: true,
} as const;

function searchWhere(query?: string) {
  const normalized = query?.trim();
  if (!normalized) return {};
  return {
    OR: [
      { officialName: { contains: normalized, mode: "insensitive" as const } },
      { normalizedName: { contains: normalized.toLocaleLowerCase("es-CO") } },
      { shortName: { contains: normalized, mode: "insensitive" as const } },
      { municipalityName: { contains: normalized, mode: "insensitive" as const } },
      { departmentName: { contains: normalized, mode: "insensitive" as const } },
      { sniesCode: { contains: normalized } },
    ],
  };
}

export async function getSelectableInstitutions(userId: number, options: InstitutionLookupOptions = {}) {
  const platformOperator = await isPlatformOperator(userId);
  const take = options.take && options.take > 0 ? Math.min(options.take, 50) : undefined;
  if (platformOperator) return prisma.institution.findMany({ where: { isEnabled: true, officialStatus: "ACTIVE", ...searchWhere(options.query) }, orderBy: { officialName: "asc" }, ...(take ? { take } : {}), select: institutionSelect });
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { accountMode: true, corporateInstitutionId: true } });
  if (user?.accountMode === "CORPORATE" && user.corporateInstitutionId) return prisma.institution.findMany({ where: { id: user.corporateInstitutionId, isEnabled: true, officialStatus: "ACTIVE" }, select: institutionSelect });
  return prisma.institution.findMany({ where: { isEnabled: true, officialStatus: "ACTIVE", memberships: { some: { userId, isActive: true, isArchived: false } }, ...searchWhere(options.query) }, orderBy: { officialName: "asc" }, ...(take ? { take } : {}), select: institutionSelect });
}

export async function setActiveInstitution(userId: number, institutionId: number) {
  const platformOperator = await isPlatformOperator(userId);
  const user = platformOperator ? null : await prisma.user.findUnique({ where: { id: userId }, select: { accountMode: true, corporateInstitutionId: true } });
  const institution = await prisma.institution.findFirst({
    where: {
      id: institutionId,
      isEnabled: true,
      officialStatus: "ACTIVE",
      ...(platformOperator
        ? {}
        : user?.accountMode === "CORPORATE" && user.corporateInstitutionId
          ? { id: user.corporateInstitutionId }
          : { memberships: { some: { userId, isActive: true, isArchived: false } } }),
    },
    select: institutionSelect,
  });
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
