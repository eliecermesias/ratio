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

export default async function CurriciaPage({
  searchParams,
}: {
  searchParams: Promise<{ institutionId?: string; programId?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const academicModule = findAcademicModule("curricia")!;
  const userId = Number(session.user.id);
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
  const requestedProgramId = Number(params.programId);
  const requestedProgram = contextualPrograms.find(
    (item) => item.program.id === requestedProgramId,
  )?.program;
  const selectedCandidate = requestedProgram;
  const selected: typeof selectedCandidate | undefined = selectedCandidate;
  let canEdit = platformOperator;
  let accessPending = false;
  if (selectedCandidate && !platformOperator) {
    try {
      await requireProgramScope(
        userId,
        selectedCandidate.id,
        "curricular.read",
      );
      try {
        await requireProgramScope(
          userId,
          selectedCandidate.id,
          "curricular.edit",
        );
        canEdit = true;
      } catch {
        canEdit = false;
      }
    } catch {
      accessPending = true;
    }
  }
  const [candidateMaps, allMaps] =
    selected && !accessPending
      ? await Promise.all([
          prisma.curriculumMap.findMany({
            where: {
              programId: selected.id,
              institutionId: selected.institutionId,
              status: { in: ["DRAFT", "CURRENT"] },
            },
            orderBy: { version: "desc" },
            include: {
              terms: { orderBy: { number: "asc" } },
              courses: {
                include: {
                  course: { include: { attachment: true } },
                  term: true,
                },
                orderBy: { position: "asc" },
              },
              prerequisites: true,
            },
          }),
          prisma.curriculumMap.findMany({
            where: {
              programId: selected.id,
              institutionId: selected.institutionId,
              status: {
                in: [
                  "DRAFT",
                  "IN_REVIEW",
                  "APPROVED",
                  "CURRENT",
                  "OBSOLETE",
                  "ARCHIVED",
                ],
              },
            },
            orderBy: { version: "desc" },
            include: {
              courses: { include: { course: true } },
              prerequisites: true,
            },
          }),
        ])
      : [[], []];
  const map =
    candidateMaps.find((item) => item.status === "DRAFT") ??
    candidateMaps.find((item) => item.status === "CURRENT") ??
    null;
  const mapHistory = allMaps.map((item) => ({
    id: item.id,
    version: item.version,
    status: item.status,
    title: item.title,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
    courses: item.courses.length,
    credits: item.courses.reduce(
      (total, course) => total + course.course.credits,
      0,
    ),
    prerequisites: item.prerequisites.length,
  }));
  const summary = map
    ? {
        credits: map.courses.reduce(
          (total, item) => total + item.course.credits,
          0,
        ),
        courses: map.courses.length,
      }
    : { credits: 0, courses: 0 };
  const programBases = new Map<string, number>();
  const usedProgramLabels = new Set<string>();
  const modalityLabel = (modality: string) =>
    ({
      PRESENCIAL: "Presencial",
      VIRTUAL: "Virtual",
      DISTANCIA: "A distancia",
      DUAL: "Dual",
    })[modality] ?? modality.toLocaleLowerCase("es-CO");
  const visiblePrograms = contextualPrograms.map(({ program }) => {
    const baseName = program.localNameOverride ?? program.officialName;
    const normalized = baseName
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("es-CO");
    const occurrence = programBases.get(normalized) ?? 0;
    programBases.set(normalized, occurrence + 1);
    const candidate = `${baseName}${occurrence === 0 ? "" : ` (${modalityLabel(program.modality)})`}`;
    const name = usedProgramLabels.has(candidate)
      ? `${candidate} - ${occurrence + 1}`
      : candidate;
    usedProgramLabels.add(name);
    return {
      id: program.id,
      name,
      institutionId: program.institutionId,
      institutionName:
        program.institution.localNameOverride ??
        program.institution.officialName,
      facultyId: program.faculty?.id ?? null,
      facultyName: program.faculty?.name ?? "Sin facultad",
    };
  });
  return (
    <div className="curricia-page">
      <section className="module-workspace-hero">
        <div className="module-workspace-heading">
          <ModuleLogo
            className="module-workspace-logo"
            module={academicModule}
            variant="display"
          />
          <div>
            <p className="eyebrow">Dashboard del módulo</p>
            <h1>{academicModule.name}</h1>
            <p>{academicModule.friendlyMessage}</p>
          </div>
        </div>
      </section>
      <section
        className="curricia-context-panel"
        aria-label="Contexto académico"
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
              para recargar la malla.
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
          selectedProgramId={selected?.id}
        />
      </section>
      {!selected ? null : accessPending ? (
        <section className="curricia-empty curricia-access-pending">
          <MapIcon aria-hidden="true" />
          <h2>Acceso curricular pendiente</h2>
          <p>
            <strong>
              {selected.localNameOverride ?? selected.officialName}
            </strong>{" "}
            está asociado y configurado, pero necesitas una responsabilidad
            curricular o una asignación docente vigente para abrir su malla.
          </p>
          <dl>
            <div>
              <dt>Periodos</dt>
              <dd>
                {selected.curricularConfiguration?.periodCount ?? "Pendiente"}
              </dd>
            </div>
            <div>
              <dt>Nombre del periodo</dt>
              <dd>
                {selected.curricularConfiguration?.periodLabel ?? "Pendiente"}
              </dd>
            </div>
          </dl>
          <Link
            className="button button-secondary"
            href="/configuracion/instituciones"
          >
            Gestionar asociación institucional
          </Link>
        </section>
      ) : !selected.curricularConfiguration ||
        selected.curricularConfiguration.periodCount < 1 ? (
        <section className="curricia-empty">
          <MapIcon aria-hidden="true" />
          <h2>La malla aún no tiene períodos configurados</h2>
          <p>
            Define la cantidad y el nombre de los períodos en Configuración →
            Programas y mallas.
          </p>
        </section>
      ) : (
        <MallaBoard
          editable={canEdit}
          program={{
            id: selected.id,
            code: selected.sniesCode,
            name: selected.localNameOverride ?? selected.officialName,
            periodCount: selected.curricularConfiguration.periodCount,
            periodLabel: selected.curricularConfiguration.periodLabel,
          }}
          summary={summary}
          mapHistory={mapHistory}
          map={
            map
              ? {
                  id: map.id,
                  version: map.version,
                  status: map.status,
                  terms: map.terms,
                  courses: map.courses.map((item) => ({
                    id: item.id,
                    termNumber: item.term.number,
                    course: {
                      ...item.course,
                      code: item.course.code ?? "Sin código",
                      attachment: item.course.attachment,
                    },
                    position: item.position,
                    posX: item.posX,
                    posY: item.posY,
                  })),
                  prerequisites: map.prerequisites,
                }
              : null
          }
        />
      )}
    </div>
  );
}
