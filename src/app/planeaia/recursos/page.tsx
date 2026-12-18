import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DashboardLayout } from "@/app/dashboard/dashboard";
import { ModuleLogo } from "@/components/module-logo";
import { findAcademicModule } from "@/lib/academic-modules";
import { prisma } from "@/lib/prisma";
import { assertPlaneaIAAuditChangesSafe } from "@/lib/planeaia/audit-policy";
import { PlaneaIAResourceRequestTable, type PlaneaIAResourceRequestRow } from "./resource-table";

const leadershipCodes = ["DIRECTOR_PROGRAMA", "DECANO", "VICERRECTOR_ACADEMICO", "RECTOR"] as const;

export default async function PlaneaIAResourceRequestsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const userId = Number(session.user.id);
  const context = await prisma.userActiveContext.findUnique({ where: { userId }, select: { activeInstitutionId: true, activeInstitution: { select: { officialName: true, localNameOverride: true } } } });
  if (!context) redirect("/seleccionar-ies");
  const assignments = await prisma.responsibilityAssignment.findMany({ where: { userId, institutionId: context.activeInstitutionId, status: "ACTIVE", responsibility: { code: { in: [...leadershipCodes] }, isActive: true } }, select: { scopeType: true, scopeId: true, responsibility: { select: { code: true } } } });
  const hasAggregateRead = assignments.some((assignment) => assignment.responsibility.code === "VICERRECTOR_ACADEMICO" || assignment.responsibility.code === "RECTOR");
  const programIds = assignments.filter((assignment) => assignment.responsibility.code === "DIRECTOR_PROGRAMA" && assignment.scopeType === "PROGRAM" && assignment.scopeId).map((assignment) => assignment.scopeId!);
  const facultyIds = assignments.filter((assignment) => assignment.responsibility.code === "DECANO" && assignment.scopeType === "FACULTY" && assignment.scopeId).map((assignment) => assignment.scopeId!);
  if (!hasAggregateRead && !programIds.length && !facultyIds.length) redirect("/planeaia");
  const requests = await prisma.planeaIAResourceRequest.findMany({ where: { institutionId: context.activeInstitutionId, ...(hasAggregateRead ? {} : { OR: [{ programId: { in: programIds.length ? programIds : [-1] } }, ...(facultyIds.length ? [{ program: { facultyId: { in: facultyIds } } }] : [])] }) }, orderBy: { updatedAt: "desc" }, select: { id: true, updatedAt: true, status: true, program: { select: { officialName: true, localNameOverride: true, faculty: { select: { name: true } } } }, course: { select: { name: true } }, academicPeriod: { select: { name: true, code: true } }, requestedBy: { select: { name: true, email: true } }, items: { select: { nameSnapshot: true, quantity: true, unit: true, neededFrom: true, neededUntil: true } } } });
  const rows: PlaneaIAResourceRequestRow[] = requests.map((request) => { const ranges = request.items.flatMap((item) => [item.neededFrom, item.neededUntil].filter((date): date is Date => Boolean(date))).map((date) => date.toLocaleDateString("es-CO")); const uniqueRanges = [...new Set(ranges)]; return { id: request.id, program: request.program.localNameOverride ?? request.program.officialName, faculty: request.program.faculty?.name ?? "", course: request.course.name, period: `${request.academicPeriod.name} · ${request.academicPeriod.code}`, requester: request.requestedBy.name ?? request.requestedBy.email ?? "Docente sin nombre", resources: request.items.map((item) => `${item.quantity} ${item.unit} · ${item.nameSnapshot}`).join("; "), neededRange: uniqueRanges.length ? uniqueRanges.join(" – ") : "Sin fecha indicada", status: request.status, updatedAt: request.updatedAt.toLocaleDateString("es-CO") }; });
  const accessLabel = hasAggregateRead ? "Consulta agregada de vicerrectoría" : facultyIds.length ? "Consulta de la facultad asignada" : "Consulta de los programas asignados";
  const auditChanges = { scope: hasAggregateRead ? "INSTITUTION" : facultyIds.length ? "FACULTY" : "PROGRAM", requestCount: rows.length, readOnly: true };
  assertPlaneaIAAuditChangesSafe(auditChanges);
  await prisma.auditEvent.create({ data: { actorId: userId, institutionId: context.activeInstitutionId, action: "PLANEAIA_RESOURCE_REQUESTS_CONSULTED", resourceType: "PlaneaIAResourceRequest", result: "SUCCESS", changes: auditChanges } });
  const academicModule = findAcademicModule("planeaia")!;
  return <DashboardLayout userName={session.user.name ?? session.user.email ?? "Usuario"} activePath="/modulos/planeaia"><main className={`module-workspace module-theme-${academicModule.tone}`}><section className="module-workspace-hero"><div className="module-workspace-heading"><ModuleLogo className="module-workspace-logo" module={academicModule} variant="display" /><div><p className="eyebrow">PlaneaIA · Recursos</p><h1>Seguimiento de recursos académicos</h1><p>IES activa: {context.activeInstitution.localNameOverride ?? context.activeInstitution.officialName}. La vista respeta tu alcance institucional y no reserva recursos.</p></div></div></section><PlaneaIAResourceRequestTable rows={rows} accessLabel={accessLabel} /></main></DashboardLayout>;
}
