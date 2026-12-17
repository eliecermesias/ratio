import { auth } from "@/auth";
import { DashboardLayout } from "@/app/dashboard/dashboard";
import { getCurriciaPrograms } from "@/lib/curricia/access";
import { prisma } from "@/lib/prisma";
import { getEffectiveInstitutionalPermissions } from "@/lib/institutional-authorization";
import { isPlatformOperator } from "@/lib/catalog/access";
import { redirect } from "next/navigation";
import { ProgramConfigGrid } from "./program-config-grid";

export default async function ProgramConfigurationPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const userId = Number(session.user.id);
  const activeContext = await prisma.userActiveContext.findUnique({ where: { userId }, select: { activeInstitutionId: true, activeInstitution: { select: { officialName: true, localNameOverride: true } } } });
  const programs = activeContext ? await getCurriciaPrograms(userId, activeContext.activeInstitutionId) : [];
  const [platformOperator, permissions, users, leaders] = await Promise.all([
    isPlatformOperator(Number(session.user.id)),
    getEffectiveInstitutionalPermissions(Number(session.user.id)),
    prisma.userInstitution.findMany({ where: { institutionId: { in: programs.map(({ program }) => program.institutionId) }, isActive: true, isArchived: false }, select: { institutionId: true, user: { select: { id: true, name: true, email: true, profile: { select: { documentNumber: true } } } } } }),
    prisma.userSecurityProfileAssignment.findMany({ where: { institutionId: { in: programs.map(({ program }) => program.institutionId) }, status: "ACTIVE", scopeType: "PROGRAM", profile: { responsibilities: { some: { responsibility: { code: "DIRECTOR_PROGRAMA" } } } } }, select: { scopeId: true, user: { select: { id: true, name: true, email: true } } } }),
  ]);
  const leaderByProgram = new Map(leaders.filter((item) => item.scopeId).map((item) => [item.scopeId as number, { id: item.user.id, name: item.user.name ?? item.user.email ?? "Usuario" }]));
  const rows = programs.map(({ program }) => ({ id: program.id, institutionId: program.institutionId, facultyName: program.faculty?.name ?? "Sin facultad", name: program.localNameOverride ?? program.officialName, periodCount: program.curricularConfiguration?.periodCount ?? null, periodLabel: program.curricularConfiguration?.periodLabel ?? "Semestre", periodDurationWeeks: program.curricularConfiguration?.periodDurationWeeks ?? null, documentLabel: program.curricularConfiguration?.documentLabel ?? "Microcurrículo", syllabiaElements: program.curricularConfiguration?.syllabiaElements ?? null, syllabiaElementOrder: program.curricularConfiguration?.syllabiaElementOrder ?? null, director: leaderByProgram.get(program.id) ?? null }));
  const canManage = platformOperator || permissions.has("security.profiles.manage");
  return <DashboardLayout userName={session.user.name ?? session.user.email ?? "Docente"} activePath="/configuracion/programas"><section className="settings-index settings-section-page"><header className="settings-index-heading"><h1>Programas y mallas</h1><p>Define la cantidad real de semestres o periodos curriculares y asigna el director de cada programa. Los cambios se guardan automáticamente y determinan las columnas de la malla en CurricIA.</p>{activeContext?.activeInstitution && <span className="active-institution-label">{activeContext.activeInstitution.localNameOverride ?? activeContext.activeInstitution.officialName}</span>}</header>{activeContext ? rows.length ? <ProgramConfigGrid programs={rows} users={users.map((item) => ({ id: item.user.id, name: item.user.name ?? item.user.email ?? "Usuario", email: item.user.email ?? "", documentNumber: item.user.profile?.documentNumber ?? "" }))} canManage={canManage} /> : <div className="settings-panel" role="status"><strong>No hay programas asociados a la IES activa</strong><p>Asocia programas académicos a esta institución para configurar sus mallas.</p></div> : <div className="settings-panel" role="status"><strong>No hay una IES activa</strong><p>Selecciona la institución de trabajo desde Instituciones para consultar sus programas y mallas.</p></div>}</section></DashboardLayout>;
}
