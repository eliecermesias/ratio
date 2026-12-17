import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DashboardLayout } from "@/app/dashboard/dashboard";
import { prisma } from "@/lib/prisma";
import { getCurriciaPrograms } from "@/lib/curricia/access";
import { listCurricularReferences } from "@/lib/syllabia/academic-configuration";

const typeLabels: Record<string, string> = { PEO: "PEO", OA: "Objetivo de aprendizaje", COMPETENCY: "Competencia", RA: "Resultado de aprendizaje", FRAMEWORK_CRITERION: "Criterio de marco", EVIDENCE: "Evidencia" };
const originLabels: Record<string, string> = { INSTITUTIONAL: "Institucional", PROGRAM: "Programa", EXTERNAL: "Externa", ACADEMIC_FRAMEWORK: "Marco académico", LEGACY_UNCLASSIFIED: "Legado sin clasificar" };

export default async function AcademicConfigurationPage({ searchParams }: { searchParams: Promise<{ programId?: string }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const userId = Number(session.user.id);
  const [programs, activeContext] = await Promise.all([
    getCurriciaPrograms(userId),
    prisma.userActiveContext.findUnique({ where: { userId }, select: { activeInstitutionId: true, activeInstitution: { select: { officialName: true, localNameOverride: true } } } }),
  ]);
  const params = await searchParams;
  const selected = programs.map(({ program }) => program).find((program) => program.id === Number(params.programId)) ?? programs[0]?.program;
  const references = selected ? await listCurricularReferences(userId, selected.id, true) : [];
  const frameworks = activeContext ? await prisma.externalFramework.findMany({ where: { OR: [{ institutionId: null }, { institutionId: activeContext.activeInstitutionId }] }, orderBy: [{ code: "asc" }, { version: "desc" }], include: { references: selected ? { where: { programId: selected.id }, select: { id: true } } : { select: { id: true } } } }) : [];
  return <DashboardLayout userName={session.user.name ?? session.user.email ?? "Usuario"} activePath="/configuracion/academica" isAdmin={false}>
    <main className="institution-page institution-wide">
      <section className="institution-card institution-card-wide">
        <p className="eyebrow">Configuración académica</p>
        <h1>Catálogo curricular y marcos externos</h1>
        <p>Consulta las fuentes institucionales y programáticas que SyllabIA utiliza. Los criterios externos, como ABET, conservan su texto, origen y versión en solo lectura.</p>
        {activeContext?.activeInstitution && <p className="active-institution-label">IES activa: {activeContext.activeInstitution.localNameOverride ?? activeContext.activeInstitution.officialName}</p>}
        {programs.length ? <label className="academic-config-program-picker">Programa<select value={selected?.id ?? ""} disabled aria-label="Programa seleccionado"><option value="" disabled>Selecciona un programa desde el contexto</option>{programs.map(({ program }) => <option value={program.id} key={program.id}>{program.localNameOverride ?? program.officialName}</option>)}</select><small>Para cambiar el programa usa el selector contextual de CurricIA o SyllabIA.</small></label> : <div className="settings-panel" role="status"><strong>No hay programas autorizados</strong><p>La configuración solo muestra programas dentro de la IES activa y del alcance de tu responsabilidad.</p></div>}
        {selected && <>
          <h2>Referencias de {selected.localNameOverride ?? selected.officialName}</h2>
          <div className="academic-config-table-wrap"><table className="academic-config-table"><caption className="sr-only">Referencias curriculares autorizadas</caption><thead><tr><th>Tipo</th><th>Código</th><th>Texto fuente</th><th>Origen / alcance</th><th>Versión</th><th>Estado</th></tr></thead><tbody>{references.map((reference) => <tr key={reference.id}><td data-label="Tipo">{typeLabels[reference.type] ?? reference.type}</td><td data-label="Código"><strong>{reference.code}</strong>{reference.externalCode && <small>{reference.externalCode}</small>}</td><td data-label="Texto fuente">{reference.title}</td><td data-label="Origen / alcance">{originLabels[reference.origin] ?? reference.origin}<small>{reference.scope}</small></td><td data-label="Versión">v{reference.version}</td><td data-label="Estado"><span className="status-pill">{reference.immutable ? "Bloqueada" : reference.status}</span></td></tr>)}{references.length === 0 && <tr><td colSpan={6}>No hay referencias clasificadas para este programa.</td></tr>}</tbody></table></div>
        </>}
        <h2>Marcos externos</h2>
        <div className="academic-config-table-wrap"><table className="academic-config-table"><caption className="sr-only">Marcos externos versionados</caption><thead><tr><th>Marco</th><th>Proveedor</th><th>Versión</th><th>Fuente</th><th>Estado</th><th>Criterios vinculados</th></tr></thead><tbody>{frameworks.map((framework) => <tr key={framework.id}><td data-label="Marco"><strong>{framework.code}</strong><small>{framework.name}</small></td><td data-label="Proveedor">{framework.provider}</td><td data-label="Versión">{framework.version}</td><td data-label="Fuente">{framework.sourceUri ? <a href={framework.sourceUri} target="_blank" rel="noreferrer">Evidencia oficial</a> : "Manifiesto controlado"}</td><td data-label="Estado"><span className="status-pill">{framework.immutable ? "Solo lectura" : framework.status}</span></td><td data-label="Criterios vinculados">{framework.references.length}</td></tr>)}{frameworks.length === 0 && <tr><td colSpan={6}>No hay marcos externos cargados en esta IES.</td></tr>}</tbody></table></div>
        <p className="syllabia-selector-hint">La configuración didáctica —tipos y actividades contextualizadas— se administra dentro de SyllabIA. <Link href="/syllabia">Abrir SyllabIA</Link></p>
      </section>
    </main>
  </DashboardLayout>;
}
