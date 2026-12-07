import { BuildingLibraryIcon, MapIcon } from "@heroicons/react/24/outline";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getCurriciaPrograms } from "@/lib/curricia/access";
import { redirect } from "next/navigation";
import { ModuleLogo } from "@/components/module-logo";
import { findAcademicModule } from "@/lib/academic-modules";
import { MallaBoard } from "./malla-board";
import { CurriciaContextSelector } from "./context-selector";

export default async function CurriciaPage({ searchParams }: { searchParams: Promise<{ programId?: string; institutionId?: string }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const academicModule = findAcademicModule("curricia")!;
  const programs = await getCurriciaPrograms(Number(session.user.id));
  const params = await searchParams;
  const requestedProgramId = Number(params.programId);
  const requestedInstitutionId = Number(params.institutionId);
  const requestedProgram = programs.find((item) => item.program.id === requestedProgramId)?.program;
  const institutions = Array.from(new Map(programs.map(({ program }) => [program.institution.id, { id: program.institution.id, name: program.institution.localNameOverride ?? program.institution.officialName }])).values());
  const selectedInstitutionId = requestedInstitutionId || requestedProgram?.institutionId || institutions[0]?.id;
  const institutionPrograms = programs.filter(({ program }) => program.institutionId === selectedInstitutionId);
  const selected = requestedProgram?.institutionId === selectedInstitutionId ? requestedProgram : institutionPrograms[0]?.program;
  const map = selected ? await prisma.curriculumMap.findFirst({ where: { programId: selected.id, status: { in: ["DRAFT", "CURRENT"] } }, orderBy: [{ status: "asc" }, { version: "desc" }], include: { terms: { orderBy: { number: "asc" } }, courses: { include: { course: { include: { attachment: true } }, term: true }, orderBy: { position: "asc" } }, prerequisites: true } }) : null;
  const allMaps = selected ? await prisma.curriculumMap.findMany({ where: { programId: selected.id, status: { in: ["DRAFT", "IN_REVIEW", "APPROVED", "CURRENT", "OBSOLETE", "ARCHIVED"] } }, orderBy: { version: "desc" }, include: { courses: { include: { course: true } }, prerequisites: true } }) : [];
  const mapHistory = allMaps.map((item) => ({ id: item.id, version: item.version, status: item.status, title: item.title, createdAt: item.createdAt.toISOString(), updatedAt: item.updatedAt.toISOString(), courses: item.courses.length, credits: item.courses.reduce((total, course) => total + course.course.credits, 0), prerequisites: item.prerequisites.length }));
  const summary = map ? { credits: map.courses.reduce((total, item) => total + item.course.credits, 0), courses: map.courses.length, documented: await prisma.courseCurricularDocument.count({ where: { mapId: map.id, status: "CURRENT" } }), raCoverage: await prisma.courseCurricularDocument.count({ where: { mapId: map.id, status: "CURRENT", references: { some: { reference: { type: "RA", isActive: true } } } } }) } : { credits: 0, courses: 0, documented: 0, raCoverage: 0 };
  const visiblePrograms = programs.map(({ program }) => ({ id: program.id, institutionId: program.institutionId, name: program.localNameOverride ?? program.officialName }));
  return <div className="curricia-page">
    <section className="module-workspace-hero"><div className="module-workspace-heading"><ModuleLogo className="module-workspace-logo" module={academicModule} variant="display" /><div><p className="eyebrow">Dashboard del módulo</p><h1>{academicModule.name}</h1><p>{academicModule.friendlyMessage}</p></div></div></section>
    <section className="curricia-context-panel" aria-label="Contexto académico"><div className="curricia-context-title"><BuildingLibraryIcon aria-hidden="true" /><div><strong>Contexto de trabajo</strong><span>Selecciona la IES y el programa para recargar la malla.</span></div></div><CurriciaContextSelector institutions={institutions} programs={visiblePrograms} selectedInstitutionId={selectedInstitutionId} selectedProgramId={selected?.id} /></section>
    {!selected ? <section className="curricia-empty"><MapIcon aria-hidden="true" /><h2>No hay programas asociados</h2><p>Configura la asociación institucional y el programa antes de construir una malla.</p></section> : !selected.curricularConfiguration || selected.curricularConfiguration.periodCount < 1 ? <section className="curricia-empty"><MapIcon aria-hidden="true" /><h2>La malla aún no tiene períodos configurados</h2><p>Define la cantidad y el nombre de los períodos en Configuración → Programas y mallas.</p></section> : <MallaBoard program={{ id: selected.id, code: selected.sniesCode, name: selected.localNameOverride ?? selected.officialName, periodCount: selected.curricularConfiguration.periodCount, periodLabel: selected.curricularConfiguration.periodLabel }} summary={summary} mapHistory={mapHistory} map={map ? { id: map.id, version: map.version, terms: map.terms, courses: map.courses.map((item) => ({ id: item.id, termNumber: item.term.number, course: { ...item.course, code: item.course.code ?? "Sin código", attachment: item.course.attachment }, position: item.position, posX: item.posX, posY: item.posY })), prerequisites: map.prerequisites } : null} />}
  </div>;
}
