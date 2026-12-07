import { auth } from "@/auth";
import { DashboardLayout } from "@/app/dashboard/dashboard";
import { getCurriciaPrograms } from "@/lib/curricia/access";
import { redirect } from "next/navigation";
import { ProgramConfigGrid } from "./program-config-grid";

export default async function ProgramConfigurationPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const programs = await getCurriciaPrograms(Number(session.user.id));
  const rows = programs.map(({ program }) => ({ id: program.id, institutionName: program.institution.localNameOverride ?? program.institution.officialName, name: program.localNameOverride ?? program.officialName, periodCount: program.curricularConfiguration?.periodCount ?? null, periodLabel: program.curricularConfiguration?.periodLabel ?? "Semestre", periodDurationWeeks: program.curricularConfiguration?.periodDurationWeeks ?? null, documentLabel: program.curricularConfiguration?.documentLabel ?? "Microcurrículo" }));
  return <DashboardLayout userName={session.user.name ?? session.user.email ?? "Docente"} activePath="/configuracion/programas"><section className="settings-index settings-section-page"><header className="settings-index-heading"><h1>Programas y mallas</h1><p>Define la cantidad real de semestres o periodos curriculares de cada programa. Los cambios se guardan automáticamente y determinan las columnas de la malla en CurricIA.</p></header>{rows.length ? <ProgramConfigGrid programs={rows} /> : <div className="settings-panel" role="status"><strong>No hay programas asociados</strong><p>Asocia un programa académico para configurarlo.</p></div>}</section></DashboardLayout>;
}
