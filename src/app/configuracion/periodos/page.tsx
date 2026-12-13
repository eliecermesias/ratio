import { auth } from "@/auth";
import { DashboardLayout } from "@/app/dashboard/dashboard";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { PeriodConfigGrid } from "./period-config-grid";

export default async function AcademicPeriodsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const userId = Number(session.user.id);
  const context = await prisma.userActiveContext.findUnique({ where: { userId }, select: { activeInstitutionId: true, activeInstitution: { select: { officialName: true, localNameOverride: true } } } });
  const institutions = context ? [{ id: context.activeInstitutionId, name: context.activeInstitution.localNameOverride ?? context.activeInstitution.officialName }] : [];
  const periods = context ? await prisma.academicPeriod.findMany({ where: { institutionId: context.activeInstitutionId }, orderBy: { startsAt: "desc" } }) : [];
  const serializablePeriods = periods.map((period) => ({ id: period.id, institutionId: period.institutionId, code: period.code, name: period.name, startsAt: period.startsAt.toISOString().slice(0, 10), endsAt: period.endsAt.toISOString().slice(0, 10), status: period.status, isCurrent: period.isCurrent }));
  return <DashboardLayout userName={session.user.name ?? session.user.email ?? "Docente"} activePath="/configuracion/periodos"><section className="settings-index settings-section-page"><header className="settings-index-heading"><h1>Periodos académicos</h1><p>Administra los ciclos de la IES activa. Agrega periodos y ajusta nombres o fechas; los cambios se guardan automáticamente.</p>{institutions[0] && <span className="active-institution-label">{institutions[0].name}</span>}</header>{institutions.length > 0 ? <PeriodConfigGrid institutions={institutions} periods={serializablePeriods} /> : <div className="settings-panel" role="status"><strong>No hay una IES activa</strong><p>Selecciona una institución de trabajo desde Instituciones para consultar y configurar sus periodos académicos.</p></div>}</section></DashboardLayout>;
}
