import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DashboardLayout } from "@/app/dashboard/dashboard";
import { ModuleLogo } from "@/components/module-logo";
import { prisma } from "@/lib/prisma";
import { getCurriciaPrograms } from "@/lib/curricia/access";
import { requireProgramScope } from "@/lib/curricia/access";
import { isPlatformOperator, isSuperadmin } from "@/lib/catalog/access";
import { findAcademicModule } from "@/lib/academic-modules";
import { CurriciaProgramSelector } from "@/app/curricia/context-selector";
import { SyllabiaBoard } from "./syllabia-board";
import { listCurricularReferences } from "@/lib/syllabia/academic-configuration";
import { isSyllabiaTeacher } from "@/lib/syllabia/access";

export default async function SyllabiaPage({
  searchParams,
}: {
  searchParams: Promise<{
    institutionId?: string;
    programId?: string;
    courseId?: string;
  }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const userId = Number(session.user.id);
  const academicModule = findAcademicModule("syllabia")!;
  const params = await searchParams;
  const requestedInstitutionId = Number(params.institutionId);
  const validRequestedInstitutionId =
    Number.isInteger(requestedInstitutionId) && requestedInstitutionId > 0
      ? requestedInstitutionId
      : undefined;
  const [platformOperator, superadmin, activeContext] = await Promise.all([
    isPlatformOperator(userId),
    isSuperadmin(userId),
    prisma.userActiveContext.findUnique({
      where: { userId },
      select: {
        activeInstitutionId: true,
        activeInstitution: {
          select: {
            officialName: true,
            localNameOverride: true,
            municipalityName: true,
          },
        },
      },
    }),
  ]);
  const canChooseInstitution = platformOperator && !superadmin;
  const selectedInstitutionId = superadmin
    ? activeContext?.activeInstitutionId
    : canChooseInstitution
      ? validRequestedInstitutionId
      : activeContext?.activeInstitutionId;
  const institutionScope = platformOperator
    ? (selectedInstitutionId ?? -1)
    : undefined;
  const [programs, selectedInstitution] = await Promise.all([
    getCurriciaPrograms(userId, institutionScope),
    canChooseInstitution && selectedInstitutionId
      ? prisma.institution.findFirst({
          where: {
            id: selectedInstitutionId,
            isEnabled: true,
            officialStatus: "ACTIVE",
          },
          select: {
            id: true,
            officialName: true,
            localNameOverride: true,
            municipalityName: true,
          },
        })
      : Promise.resolve(null),
  ]);
  const contextualPrograms = selectedInstitutionId
    ? programs.filter(
        ({ program }) => program.institutionId === selectedInstitutionId,
      )
    : [];
  const selectedProgram = contextualPrograms.find(
    ({ program }) => program.id === Number(params.programId),
  )?.program;
  const visiblePrograms = contextualPrograms.map(({ program }) => ({
    id: program.id,
    name: program.localNameOverride ?? program.officialName,
    institutionId: program.institutionId,
    institutionName:
      program.institution.localNameOverride ?? program.institution.officialName,
    facultyId: program.faculty?.id ?? null,
    facultyName: program.faculty?.name ?? "Sin facultad",
  }));
  const teacherProfile = await isSyllabiaTeacher(userId);
  let canEdit = platformOperator && !teacherProfile;
  if (selectedProgram && !platformOperator && !teacherProfile) {
    try {
      await requireProgramScope(userId, selectedProgram.id, "curricular.edit");
      canEdit = true;
    } catch {
      canEdit = false;
    }
  }
  const map = selectedProgram
    ? await prisma.curriculumMap.findFirst({
        where: {
          programId: selectedProgram.id,
          institutionId: selectedProgram.institutionId,
          status: "CURRENT",
        },
        orderBy: { version: "desc" },
        include: {
          terms: { orderBy: { number: "asc" } },
          courses: {
            include: { course: true, term: true },
            orderBy: { position: "asc" },
          },
          documents: {
            where: {
              status: { in: ["DRAFT", "IN_REVIEW", "APPROVED", "CURRENT"] },
            },
            orderBy: { version: "desc" },
            select: {
              id: true,
              courseId: true,
              label: true,
              content: true,
              status: true,
              version: true,
              references: {
                include: {
                  reference: {
                    select: {
                      id: true,
                      type: true,
                      code: true,
                      title: true,
                      titleEnglish: true,
                      origin: true,
                      scope: true,
                      version: true,
                      status: true,
                      immutable: true,
                      framework: {
                        select: { code: true, version: true, name: true },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      })
    : null;
  const [definitions, activityTypes, curricularReferences] =
    selectedProgram && map
      ? await Promise.all([
          prisma.syllabiaCourseDefinition.findMany({
            where: {
              programId: selectedProgram.id,
              institutionId: selectedProgram.institutionId,
              sourceMapId: map.id,
              courseId: { in: map.courses.map(({ courseId }) => courseId) },
            },
            orderBy: { version: "desc" },
            select: {
              id: true,
              courseId: true,
              status: true,
              version: true,
              content: true,
              entryProfile: true,
              exitProfile: true,
              masteryCriteria: true,
              activities: {
                orderBy: { position: "asc" },
                select: {
                  id: true,
                  activityTypeId: true,
                  activityTypeVersion: true,
                  name: true,
                  description: true,
                  modality: true,
                  dedicationMinutes: true,
                  position: true,
                  status: true,
                  references: { select: { referenceId: true } },
                },
              },
            },
          }),
          prisma.syllabiaActivityType.findMany({
            where: {
              OR: [
                { institutionId: selectedProgram.institutionId },
                { institutionId: null, isBase: true },
              ],
              status: "ACTIVE",
            },
            select: {
              id: true,
              baseCode: true,
              code: true,
              label: true,
              category: true,
              description: true,
              mainCompetence: true,
              version: true,
              status: true,
              institutionId: true,
            },
            orderBy: [{ label: "asc" }, { version: "desc" }],
          }),
          listCurricularReferences(userId, selectedProgram.id, true),
        ])
      : [[], [], []];
  const curricularReferenceView = curricularReferences.map((reference) => ({
    id: reference.id,
    type: reference.type,
    code: reference.code,
    title: reference.title,
    titleEnglish: reference.titleEnglish,
    scopeLabel: reference.scopeLabel,
    origin: reference.origin,
    scope: reference.scope,
    version: reference.version,
    status: reference.status,
    immutable: reference.immutable,
    isActive: reference.isActive,
  }));
  return (
    <DashboardLayout
      userName={session.user.name ?? session.user.email ?? "Docente"}
      activePath="/syllabia"
      isAdmin={false}
    >
      <main className="curricia-page syllabia-page">
        <section className="module-workspace-hero">
          <div className="module-workspace-heading">
            <ModuleLogo
              className="module-workspace-logo"
              module={academicModule}
              variant="display"
            />
            <div>
              <p className="eyebrow">SyllabIA · Definición de contenidos</p>
              <h1>Programas y planes de curso</h1>
              <p>
                Construye la experiencia formativa desde el contexto vigente de
                CurricIA, sin duplicar su información.
              </p>
            </div>
          </div>
        </section>
        <section
          className="curricia-context-panel"
          aria-label="Seleccionar contexto curricular"
        >
          <div className="curricia-context-title">
            <div>
              <strong>
                {canChooseInstitution
                  ? "Contexto curricular"
                  : `IES activa: ${activeContext ? `${activeContext.activeInstitution.localNameOverride ?? activeContext.activeInstitution.officialName} - ${activeContext.activeInstitution.municipalityName}` : "Sin seleccionar"}`}
              </strong>
              <span>
                Filtra por{" "}
                {canChooseInstitution
                  ? "IES, facultad y programa"
                  : "facultad y programa de la IES activa"}{" "}
                para mostrar la malla vigente.
              </span>
            </div>
          </div>
          <CurriciaProgramSelector
            institutions={
              canChooseInstitution
                ? selectedInstitution
                  ? [
                      {
                        id: selectedInstitution.id,
                        name:
                          selectedInstitution.localNameOverride ??
                          selectedInstitution.officialName,
                        municipalityName: selectedInstitution.municipalityName,
                      },
                    ]
                  : []
                : undefined
            }
            programs={visiblePrograms}
            selectedInstitutionId={selectedInstitutionId}
            selectedProgramId={selectedProgram?.id}
          />
        </section>
        {!selectedProgram ? null : !map ? (
          <section className="curricia-empty">
            <h2>No hay una malla publicada disponible</h2>
            <p>
              CurricIA debe publicar una malla antes de definir contenidos en
              SyllabIA. Los borradores no son fuente oficial.
            </p>
            <Link className="button button-secondary" href="/curricia">
              Abrir CurricIA
            </Link>
          </section>
        ) : (
          <SyllabiaBoard
            programId={selectedProgram.id}
            mapId={map.id}
            periodLabel={
              selectedProgram.curricularConfiguration?.periodLabel ?? "Período"
            }
            terms={map.terms}
            courses={map.courses.map(({ id, term, course }) => {
              const document = map.documents.find(
                (item) => item.courseId === course.id,
              );
              return {
                id,
                termNumber: term.number,
                termDurationWeeks: term.durationWeeks,
                course,
                hasCurricularDocument: Boolean(document),
                document,
              };
            })}
            definitions={definitions}
            activityTypes={activityTypes}
            curricularReferences={curricularReferenceView}
            syllabiaElements={
              selectedProgram.curricularConfiguration?.syllabiaElements
            }
            editable={canEdit}
          />
        )}
      </main>
    </DashboardLayout>
  );
}
