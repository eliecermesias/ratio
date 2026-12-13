import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/catalog/access";
import { getEffectiveInstitutionalPermissions } from "@/lib/institutional-authorization";
import { isPlatformOperator } from "@/lib/catalog/access";
import { SecurityShell } from "@/app/seguridad/security-shell";
import { FacultyManagement } from "@/app/seguridad/faculty-management";

export default async function FacultiesConfigurationPage() {
  const userId = await requireUser();
  const context = await prisma.userActiveContext.findUnique({ where: { userId }, select: { activeInstitutionId: true, activeInstitution: { select: { officialName: true, localNameOverride: true } } } });
  if (!context) return <SecurityShell activePath="/configuracion/facultades" breadcrumbLabel="Facultades"><div className="institution-workspace"><header className="institution-page-heading"><div><h1>Facultades</h1><p>Administra las facultades de la IES activa.</p></div></header><section className="settings-panel" role="status"><p className="security-empty-state">Selecciona una IES activa para administrar sus facultades.</p></section></div></SecurityShell>;
  const [faculties, programs, platformOperator, permissions] = await Promise.all([
    prisma.academicFaculty.findMany({ where: { institutionId: context.activeInstitutionId, isEnabled: true }, orderBy: { name: "asc" }, select: { id: true, code: true, name: true, _count: { select: { programs: true } } } }),
    prisma.academicProgramCatalogEntry.findMany({ where: { institutionId: context.activeInstitutionId, isEnabled: true, officialStatus: "ACTIVE" }, orderBy: { officialName: "asc" }, select: { id: true, officialName: true, localNameOverride: true, academicLevel: true, modality: true, facultyId: true } }),
    isPlatformOperator(userId),
    getEffectiveInstitutionalPermissions(userId),
  ]);
  const users = await prisma.userInstitution.findMany({ where: { institutionId: context.activeInstitutionId, isActive: true, isArchived: false }, orderBy: { user: { name: "asc" } }, select: { user: { select: { id: true, name: true, email: true, profile: { select: { documentNumber: true } } } } } });
  const leaders = await prisma.userSecurityProfileAssignment.findMany({ where: { institutionId: context.activeInstitutionId, status: "ACTIVE", scopeType: { in: ["FACULTY", "PROGRAM"] }, profile: { responsibilities: { some: { responsibility: { code: { in: ["DECANO", "DIRECTOR_PROGRAMA"] } } } } } }, select: { scopeType: true, scopeId: true, profile: { select: { responsibilities: { select: { responsibility: { select: { code: true } } } } } }, user: { select: { id: true, name: true, email: true } } } });
  const facultyLeaders = new Map<number, { id: number; name: string }>();
  const programLeaders = new Map<number, { id: number; name: string }>();
  for (const leader of leaders) {
    const codes = leader.profile.responsibilities.map((item) => item.responsibility.code);
    const entry = { id: leader.user.id, name: leader.user.name ?? leader.user.email ?? "Usuario" };
    if (leader.scopeType === "FACULTY" && leader.scopeId && codes.includes("DECANO")) facultyLeaders.set(leader.scopeId, entry);
    if (leader.scopeType === "PROGRAM" && leader.scopeId && codes.includes("DIRECTOR_PROGRAMA")) programLeaders.set(leader.scopeId, entry);
  }
  const canManage = platformOperator || permissions.has("security.responsibilities.manage");
  const programRows = programs.map((program) => ({ id: program.id, name: program.localNameOverride ?? program.officialName, academicLevel: program.academicLevel, modality: program.modality, facultyId: program.facultyId, director: programLeaders.get(program.id) ?? null }));
  return <SecurityShell activePath="/configuracion/facultades" breadcrumbLabel="Facultades"><div className="institution-workspace"><header className="institution-page-heading"><div><h1>Facultades</h1><p>Administra facultades, programas asociados y decanaturas.</p><span className="active-institution-label">{context.activeInstitution.localNameOverride ?? context.activeInstitution.officialName}</span></div><div className="institution-count"><strong>{faculties.length}</strong><span>Facultades</span></div></header><FacultyManagement institutionId={context.activeInstitutionId} canManage={canManage} users={users.map((item) => ({ id: item.user.id, name: item.user.name ?? item.user.email ?? "Usuario", email: item.user.email ?? "", documentNumber: item.user.profile?.documentNumber ?? "" }))} faculties={faculties.map((faculty) => ({ id: faculty.id, code: faculty.code, name: faculty.name, programCount: faculty._count.programs, programs: programRows.filter((program) => program.facultyId === faculty.id), dean: facultyLeaders.get(faculty.id) ?? null }))} programs={programRows} /></div></SecurityShell>;
}
