import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DashboardLayout } from "@/app/dashboard/dashboard";
import { ModuleLogo } from "@/components/module-logo";
import { prisma } from "@/lib/prisma";
import { getCurriciaPrograms } from "@/lib/curricia/access";
import { requireProgramScope } from "@/lib/curricia/access";
import { isPlatformOperator } from "@/lib/catalog/access";
import { findAcademicModule } from "@/lib/academic-modules";
import { CurriciaProgramSelector } from "@/app/curricia/context-selector";
import { SyllabiaBoard } from "./syllabia-board";

export default async function SyllabiaPage({ searchParams }: { searchParams: Promise<{ institutionId?: string; programId?: string; courseId?: string }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const userId = Number(session.user.id);
  const academicModule = findAcademicModule("syllabia")!;
  const [programs, platformOperator, activeContext] = await Promise.all([
    getCurriciaPrograms(userId),
    isPlatformOperator(userId),
    prisma.userActiveContext.findUnique({ where: { userId }, select: { activeInstitutionId: true, activeInstitution: { select: { officialName: true, localNameOverride: true, municipalityName: true } } } }),
  ]);
  const params = await searchParams;
  const institutions = platformOperator ? await prisma.institution.findMany({ where: { isEnabled: true, officialStatus: "ACTIVE" }, select: { id: true, officialName: true, localNameOverride: true, municipalityName: true }, orderBy: { officialName: "asc" } }) : [];
  const selectedInstitutionId = platformOperator ? Number(params.institutionId) : activeContext?.activeInstitutionId;
  const contextualPrograms = selectedInstitutionId ? programs.filter(({ program }) => program.institutionId === selectedInstitutionId) : [];
  const selectedProgram = contextualPrograms.find(({ program }) => program.id === Number(params.programId))?.program;
  const visiblePrograms = contextualPrograms.map(({ program }) => ({ id: program.id, name: program.localNameOverride ?? program.officialName, institutionId: program.institutionId, institutionName: program.institution.localNameOverride ?? program.institution.officialName, facultyId: program.faculty?.id ?? null, facultyName: program.faculty?.name ?? "Sin facultad" }));
  let canEdit = platformOperator;
  if (selectedProgram && !platformOperator) {
    try { await requireProgramScope(userId, selectedProgram.id, "curricular.edit"); canEdit = true; } catch { canEdit = false; }
  }
  const map = selectedProgram ? await prisma.curriculumMap.findFirst({ where: { programId: selectedProgram.id, institutionId: selectedProgram.institutionId, status: { in: ["DRAFT", "CURRENT"] } }, orderBy: [{ status: "asc" }, { version: "desc" }], include: { terms: { orderBy: { number: "asc" } }, courses: { include: { course: true, term: true }, orderBy: { position: "asc" } }, documents: { where: { status: { in: ["DRAFT", "IN_REVIEW", "APPROVED", "CURRENT"] } }, orderBy: { version: "desc" }, select: { id: true, courseId: true, label: true, content: true, status: true, version: true, references: { include: { reference: { select: { id: true, type: true, code: true, title: true } } } } } } } }) : null;
  const definitions = selectedProgram && map ? await prisma.syllabiaCourseDefinition.findMany({ where: { programId: selectedProgram.id, institutionId: selectedProgram.institutionId, courseId: { in: map.courses.map(({ courseId }) => courseId) } }, orderBy: { version: "desc" }, select: { id: true, courseId: true, status: true, version: true, content: true, entryProfile: true, exitProfile: true, masteryCriteria: true } }) : [];
  return <DashboardLayout userName={session.user.name ?? session.user.email ?? "Docente"} activePath="/syllabia" isAdmin={false}>
    <main className="curricia-page syllabia-page">
      <section className="module-workspace-hero"><div className="module-workspace-heading"><ModuleLogo className="module-workspace-logo" module={academicModule} variant="display" /><div><p className="eyebrow">SyllabIA · Definición de contenidos</p><h1>Programas y planes de curso</h1><p>Construye la experiencia formativa desde el contexto vigente de CurricIA, sin duplicar su información.</p></div></div></section>
      <section className="curricia-context-panel" aria-label="Seleccionar contexto curricular"><div className="curricia-context-title"><div><strong>{platformOperator ? "Contexto curricular" : `IES activa: ${activeContext ? `${activeContext.activeInstitution.localNameOverride ?? activeContext.activeInstitution.officialName} - ${activeContext.activeInstitution.municipalityName}` : "Sin seleccionar"}`}</strong><span>Filtra por {platformOperator ? "IES, facultad y programa" : "facultad y programa"} para mostrar la malla vigente.</span></div></div><CurriciaProgramSelector institutions={platformOperator ? institutions.map((institution) => ({ id: institution.id, name: institution.localNameOverride ?? institution.officialName, municipalityName: institution.municipalityName })) : undefined} programs={visiblePrograms} selectedInstitutionId={selectedInstitutionId} selectedProgramId={selectedProgram?.id} /></section>
      {!selectedProgram ? null : !map ? <section className="curricia-empty"><h2>No hay una malla vigente o en borrador disponible</h2><p>CurricIA debe crear o publicar una malla antes de definir contenidos en SyllabIA.</p><Link className="button button-secondary" href="/curricia">Abrir CurricIA</Link></section> : <SyllabiaBoard programId={selectedProgram.id} mapId={map.id} periodLabel={selectedProgram.curricularConfiguration?.periodLabel ?? "Período"} terms={map.terms} courses={map.courses.map(({ id, term, course }) => { const document = map.documents.find((item) => item.courseId === course.id); return { id, termNumber: term.number, course, hasCurricularDocument: Boolean(document), document }; })} definitions={definitions} editable={canEdit} />}
    </main>
  </DashboardLayout>;
}
