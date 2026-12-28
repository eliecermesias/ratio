import { prisma } from "../prisma.ts";

export async function isSyllabiaTeacher(userId: number) {
  const { isPlatformOperator } = await import("../catalog/access.ts");
  if (await isPlatformOperator(userId)) return false;
  return Boolean(
    await prisma.userInstitution.findFirst({
      where: {
        userId,
        role: "DOCENTE",
        isActive: true,
        isArchived: false,
        OR: [{ endsAt: null }, { endsAt: { gte: new Date() } }],
      },
      select: { id: true },
    }),
  );
}

export async function assertSyllabiaMutationAllowed(userId: number) {
  if (await isSyllabiaTeacher(userId)) {
    throw new Error(
      "El perfil docente puede consultar SyllabIA, pero no puede agregar ni modificar sus tarjetas.",
    );
  }
}
