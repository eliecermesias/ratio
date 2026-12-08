import { MapIcon } from "@heroicons/react/24/outline";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getCurriciaPrograms } from "@/lib/curricia/access";
import { requireProgramScope } from "@/lib/curricia/access";
import { isPlatformOperator, isSuperadmin } from "@/lib/catalog/access";
import { redirect } from "next/navigation";
import { ModuleLogo } from "@/components/module-logo";
import { findAcademicModule } from "@/lib/academic-modules";
import { MallaBoard } from "./malla-board";
import { CurriciaProgramSelector } from "./context-selector";
import Link from "next/link";

export default async function CurriciaPage({ searchParams }: { searchParams: Promise<{ programId?: string }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const academicModule = findAcademicModule("curricia")!;
  const programs = await getCurriciaPrograms(Number(session.user.id));
  const params = await searchParams;
  const requestedProgramId = Number(params.programId);
  const requestedProgram = programs.find((item) => item.program.id === requestedProgramId)?.program;
  const selectedCandidate = requestedProgram ?? programs[0]?.program;
  const selected: typeof selectedCandidate | undefined = selectedCandidate;
  const platformOperator = (await isSuperadmin(Number(session.user.id))) || (await isPlatformOperator(Number(session.user.id)));
  let canEdit = platformOperator;
  let accessPending = false;
  if (selectedCandidate && !platformOperator) {
    try {
      const authorization = await requireProgramScope(Number(session.user.id), selectedCandidate.id);
      canEdit = Boolean(authorization.responsibility || authorization.superadmin);
    } catch {
      accessPending = true;
    }
  }
  const map = selected && !accessPending ? await prisma.curriculumMap.findFirst({ where: { programId: selected.id, status: { in: ["DRAFT", "CURRENT"] } }, orderBy: [{ status: "asc" }, { version: "desc" }], include: { terms: { orderBy: { number: "asc" } }, courses: { include: { course: { include: { attachment: true } }, term: true }, orderBy: { position: "asc" } }, prerequisites: true } }) : null;
  const allMaps = selected && !accessPending ? await prisma.curriculumMap.findMany({ where: { programId: selected.id, status: { in: ["DRAFT", "IN_REVIEW", "APPROVED", "CURRENT", "OBSOLETE", "ARCHIVED"] } }, orderBy: { version: "desc" }, include: { courses: { include: { course: true } }, prerequisites: true } }) : [];
  const mapHistory = allMaps.map((item) => ({ id: item.id, version: item.version, status: item.status, title: item.title, createdAt: item.createdAt.toISOString(), updatedAt: item.updatedAt.toISOString(), courses: item.courses.length, credits: item.courses.reduce((total, course) => total + course.course.credits, 0), prerequisites: item.prerequisites.length }));
  const summary = map ? { credits: map.courses.reduce((total, item) => total + item.course.credits, 0), courses: map.courses.length, documented: await prisma.courseCurricularDocument.count({ where: { mapId: map.id, status: "CURRENT" } }), raCoverage: await prisma.courseCurricularDocument.count({ where: { mapId: map.id, status: "CURRENT", references: { some: { reference: { type: "RA", isActive: true } } } } }) } : { credits: 0, courses: 0, documented: 0, raCoverage: 0 };
  const visiblePrograms = programs.map(({ program }) => ({ id: program.id, name: program.localNameOverride ?? program.officialName }));
  return <div className="curricia-page">
    <section className="module-workspace-hero"><div className="module-workspace-heading"><ModuleLogo className="module-workspace-logo" module={academicModule} variant="display" /><div><p className="eyebrow">Dashboard del módulo</p><h1>{academicModule.name}</h1><p>{academicModule.friendlyMessage}</p></div></div></section>
    <section className="curricia-context-panel" aria-label="Contexto académico"><div className="curricia-context-title"><div><strong>IES activa</strong><span>El contexto institucional se selecciona desde el menú global. Elige un programa para recargar la malla.</span></div></div><CurriciaProgramSelector programs={visiblePrograms} selectedProgramId={selected?.id} /></section>
    {!selected ? <section className="curricia-empty"><MapIcon aria-hidden="true" /><h2>No hay programas asociados</h2><p>Asocia un programa a una IES desde Configuración → Instituciones.</p></section> : accessPending ? <section className="curricia-empty curricia-access-pending"><MapIcon aria-hidden="true" /><h2>Acceso curricular pendiente</h2><p><strong>{selected.localNameOverride ?? selected.officialName}</strong> está asociado y configurado, pero necesitas una responsabilidad curricular o una asignación docente vigente para abrir su malla.</p><dl><div><dt>Periodos</dt><dd>{selected.curricularConfiguration?.periodCount ?? "Pendiente"}</dd></div><div><dt>Nombre del periodo</dt><dd>{selected.curricularConfiguration?.periodLabel ?? "Pendiente"}</dd></div></dl><Link className="button button-secondary" href="/configuracion/instituciones">Gestionar asociación institucional</Link></section> : !selected.curricularConfiguration || selected.curricularConfiguration.periodCount < 1 ? <section className="curricia-empty"><MapIcon aria-hidden="true" /><h2>La malla aún no tiene períodos configurados</h2><p>Define la cantidad y el nombre de los períodos en Configuración → Programas y mallas.</p></section> : <MallaBoard editable={canEdit} program={{ id: selected.id, code: selected.sniesCode, name: selected.localNameOverride ?? selected.officialName, periodCount: selected.curricularConfiguration.periodCount, periodLabel: selected.curricularConfiguration.periodLabel }} summary={summary} mapHistory={mapHistory} map={map ? { id: map.id, version: map.version, terms: map.terms, courses: map.courses.map((item) => ({ id: item.id, termNumber: item.term.number, course: { ...item.course, code: item.course.code ?? "Sin código", attachment: item.course.attachment }, position: item.position, posX: item.posX, posY: item.posY })), prerequisites: map.prerequisites } : null} />}
  </div>;
}
