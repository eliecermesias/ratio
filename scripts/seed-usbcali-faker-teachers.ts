import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.ts";
import { MembershipOrigin, ResponsibilityScopeType, SecurityProfileType, UserInstitutionRole } from "../src/generated/prisma/enums.ts";
import { hashPassword } from "../src/lib/password-core.ts";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL no está configurada");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
const institutionId = 685;
const programIds = [30137, 30111];
const password = "12345678";
const teachers = [
  ["Laura Valentina Gómez Ríos", "laura.gomez.01"],
  ["Andrés Felipe Rodríguez Martínez", "andres.rodriguez.02"],
  ["Mariana Isabel Torres Caicedo", "mariana.torres.03"],
  ["Juan Sebastián Pérez Rengifo", "juan.perez.04"],
  ["Camila Andrea Díaz Quintero", "camila.diaz.05"],
  ["Carlos Andrés Valencia Mina", "carlos.valencia.06"],
  ["Sofía Alejandra Mosquera López", "sofia.mosquera.07"],
  ["David Esteban Cárdenas Hoyos", "david.cardenas.08"],
  ["Natalia Paola Guerrero Salazar", "natalia.guerrero.09"],
  ["Mateo José Burbano Ortiz", "mateo.burbano.10"],
] as const;

async function ensureTeacher(name: string, email: string, programId: number, profileId: number, assignedById: number) {
  const user = await prisma.user.upsert({
    where: { email },
    update: { name, passwordHash: hashPassword(password), emailVerified: new Date(), deactivatedAt: null, federatedOnboardingCompletedAt: new Date() },
    create: { email, name, passwordHash: hashPassword(password), emailVerified: new Date(), federatedOnboardingCompletedAt: new Date() },
  });
  const membership = await prisma.userInstitution.upsert({
    where: { userId_institutionId: { userId: user.id, institutionId } },
    update: { role: UserInstitutionRole.DOCENTE, origin: MembershipOrigin.FEDERATED_INSTITUTION, isActive: true, isArchived: false, endsAt: null },
    create: { userId: user.id, institutionId, role: UserInstitutionRole.DOCENTE, origin: MembershipOrigin.FEDERATED_INSTITUTION },
  });
  await prisma.userProgram.upsert({
    where: { userInstitutionId_programId: { userInstitutionId: membership.id, programId } },
    update: { isActive: true, isArchived: false, disabledByInstitution: false, endsAt: null },
    create: { userInstitutionId: membership.id, programId },
  });
  const existingProfileAssignment = await prisma.userSecurityProfileAssignment.findFirst({ where: { userId: user.id, institutionId, profileId, scopeType: ResponsibilityScopeType.PROGRAM, scopeId: programId, status: "ACTIVE" }, select: { id: true } });
  if (existingProfileAssignment) await prisma.userSecurityProfileAssignment.update({ where: { id: existingProfileAssignment.id }, data: { endsAt: null } });
  else await prisma.userSecurityProfileAssignment.create({ data: { userId: user.id, profileId, institutionId, scopeType: ResponsibilityScopeType.PROGRAM, scopeId: programId, assignedById } });
  return user;
}

try {
  const [institution, profile, operator] = await Promise.all([
    prisma.institution.findFirst({ where: { id: institutionId, isEnabled: true, officialStatus: "ACTIVE" }, select: { id: true, officialName: true } }),
    prisma.securityProfile.findFirst({ where: { code: "DOCENTE", type: SecurityProfileType.INSTITUTIONAL, status: "ACTIVE", OR: [{ institutionId: null }, { institutionId }] }, orderBy: { institutionId: "asc" }, select: { id: true } }),
    prisma.user.findFirst({ where: { globalRoles: { some: { role: { code: "SUPERADMIN" } } } }, select: { id: true } }),
  ]);
  if (!institution) throw new Error("La USB Cali (id 685) no está disponible.");
  if (!profile) throw new Error("No existe un perfil institucional DOCENTE activo.");
  if (!operator) throw new Error("No existe un usuario SUPERADMIN para asignar los perfiles.");
  const programs = await prisma.academicProgramCatalogEntry.findMany({ where: { id: { in: programIds }, institutionId, isEnabled: true, officialStatus: "ACTIVE" }, select: { id: true } });
  if (programs.length !== programIds.length) throw new Error("Uno de los programas de prueba no está activo en la USB Cali.");

  const created = [];
  for (const [index, [name, localEmail]] of teachers.entries()) {
    const user = await ensureTeacher(name, `${localEmail}@usbcali.edu.co`, programIds[index % programIds.length], profile.id, operator.id);
    created.push({ id: user.id, name: user.name, email: user.email, programId: programIds[index % programIds.length] });
  }

  const existing = await prisma.user.findFirst({ where: { OR: [{ email: "test.docente2.usbcali@usbcali.edu.co" }, { name: "Docente 2 USB Cali" }] }, select: { id: true, name: true, email: true } });
  if (existing) await ensureTeacher(existing.name ?? "Docente 2 USB Cali", existing.email ?? "test.docente2.usbcali@usbcali.edu.co", 30111, profile.id, operator.id);
  console.info(JSON.stringify({ institution: institution.officialName, password, created, associatedExisting: existing ?? null }, null, 2));
} finally {
  await prisma.$disconnect();
}
