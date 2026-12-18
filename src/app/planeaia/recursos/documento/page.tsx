import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DashboardLayout } from "@/app/dashboard/dashboard";
import { ModuleLogo } from "@/components/module-logo";
import { findAcademicModule } from "@/lib/academic-modules";
import { prisma } from "@/lib/prisma";
import { generatePlaneaIAResourceDocument } from "../document-actions";
import { PlaneaIAResourceDocumentForm } from "../document-form";

export default async function PlaneaIAResourceDocumentPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const userId = Number(session.user.id);
  const context = await prisma.userActiveContext.findUnique({ where: { userId }, select: { activeInstitutionId: true, activeInstitution: { select: { officialName: true, localNameOverride: true } } } });
  if (!context) redirect("/seleccionar-ies");
  const requests = await prisma.planeaIAResourceRequest.findMany({ where: { institutionId: context.activeInstitutionId, requestedById: userId, status: { not: "DRAFT" } }, orderBy: { updatedAt: "desc" }, select: { id: true, status: true, course: { select: { name: true } }, program: { select: { officialName: true, localNameOverride: true } }, academicPeriod: { select: { name: true, code: true } } } });
  const academicModule = findAcademicModule("planeaia")!;
  return <DashboardLayout userName={session.user.name ?? session.user.email ?? "Usuario"} activePath="/modulos/planeaia"><main className={`module-workspace module-theme-${academicModule.tone}`}><section className="module-workspace-hero"><div className="module-workspace-heading"><ModuleLogo className="module-workspace-logo" module={academicModule} variant="display" /><div><p className="eyebrow">PlaneaIA · Documentos</p><h1>Generar solicitud de recursos</h1><p>IES activa: {context.activeInstitution.localNameOverride ?? context.activeInstitution.officialName}. Elige un destinatario y conserva cada emisión como una versión auditada.</p></div></div></section><section className="planeaia-calendar-workspace"><PlaneaIAResourceDocumentForm requests={requests.map((request) => ({ id: request.id, label: `${request.course.name} · ${request.program.localNameOverride ?? request.program.officialName} · ${request.academicPeriod.name} · ${request.status}` }))} action={generatePlaneaIAResourceDocument} /></section></main></DashboardLayout>;
}
