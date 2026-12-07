import { auth } from "@/auth";
import { DashboardLayout } from "@/app/dashboard/dashboard";
import { getCurriciaPrograms } from "@/lib/curricia/access";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { PeriodConfigGrid } from "./period-config-grid";

export default async function AcademicPeriodsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const programs = await getCurriciaPrograms(Number(session.user.id));
  const institutions = Array.from(new Map(programs.map(({ program }) => [program.institution.id, { id: program.institution.id, name: program.institution.localNameOverride ?? program.institution.officialName }])).values());
  const periods = institutions.length ? await prisma.academicPeriod.findMany({ where: { institutionId: { in: institutions.map((institution) => institution.id) } }, orderBy: [{ institutionId: "asc" }, { startsAt: "desc" }] }) : [];
  const serializablePeriods = periods.map((period) => ({ id: period.id, institutionId: period.institutionId, code: period.code, name: period.name, startsAt: period.startsAt.toISOString().slice(0, 10), endsAt: period.endsAt.toISOString().slice(0, 10), status: period.status, isCurrent: period.isCurrent }));
  return <DashboardLayout userName={session.user.name ?? session.user.email ?? "Docente"} activePath="/configuracion/periodos"><section className="settings-index settings-section-page"><header className="settings-index-heading"><h1>Periodos académicos</h1><p>Administra los ciclos de cada IES desde una tabla editable. Agrega periodos y ajusta nombres o fechas; los cambios se guardan automáticamente.</p></header>{institutions.length > 0 ? <PeriodConfigGrid institutions={institutions} periods={serializablePeriods} /> : <div className="settings-panel" role="status"><strong>No hay IES asociadas</strong><p>Asocia una institución y un programa antes de crear periodos académicos.</p></div>}</section></DashboardLayout>;
}
