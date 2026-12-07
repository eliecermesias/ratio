import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { requireProgramScope } from "@/lib/curricia/access";
import { redirect } from "next/navigation";
import { PrintCloseButton } from "./close-button";

const statusLabel: Record<string, string> = { DRAFT: "Borrador", IN_REVIEW: "En revisión", APPROVED: "Aprobada", CURRENT: "Vigente", OBSOLETE: "Obsoleta", ARCHIVED: "Archivada" };

export default async function PrintableCurriculumMap({ searchParams }: { searchParams: Promise<{ mapId?: string }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const mapId = Number((await searchParams).mapId);
  if (!Number.isInteger(mapId) || mapId < 1) return <main className="curricia-print-page"><p>Malla no encontrada.</p></main>;
  const userId = Number(session.user.id);
  const map = await prisma.curriculumMap.findUnique({ where: { id: mapId }, include: { program: true, institution: true, terms: { orderBy: { number: "asc" } }, courses: { include: { course: true, term: true }, orderBy: [{ term: { number: "asc" } }, { position: "asc" }] }, prerequisites: true } });
  if (!map) return <main className="curricia-print-page"><p>Malla no encontrada.</p></main>;
  await requireProgramScope(userId, map.programId);
  const courseByMapId = new Map(map.courses.map((item) => [item.id, item]));
  return <main className="curricia-print-page"><div className="curricia-print-toolbar"><PrintCloseButton /></div><header className="curricia-print-heading"><p>CurricIA · Malla curricular</p><h1>{map.program.localNameOverride ?? map.program.officialName}</h1><div className="curricia-print-meta"><span>{map.institution.localNameOverride ?? map.institution.officialName}</span><span>Versión {map.version}</span><span>{statusLabel[map.status] ?? map.status}</span><span>Actualizada {map.updatedAt.toLocaleDateString("es-CO")}</span></div></header><section className="curricia-print-section"><h2>Distribución curricular</h2><table className="curricia-print-table"><thead><tr><th>Periodo</th><th>Código</th><th>Curso</th><th>Sigla</th><th>Créditos</th></tr></thead><tbody>{map.terms.map((term) => { const termCourses = map.courses.filter((item) => item.termId === term.id); return termCourses.length ? termCourses.map((item) => <tr key={item.id}><td>{term.label}</td><td>{item.course.code || "Sin código"}</td><td>{item.course.name}</td><td>{item.course.abbreviation || "Sin sigla"}</td><td>{item.course.credits}</td></tr>) : <tr key={term.id}><td>{term.label}</td><td colSpan={4}>Sin cursos registrados</td></tr>; })}</tbody></table></section><section className="curricia-print-section"><h2>Prerrequisitos</h2>{map.prerequisites.length ? <table className="curricia-print-table"><thead><tr><th>Prerrequisito</th><th>Curso dependiente</th></tr></thead><tbody>{map.prerequisites.map((relation) => { const source = courseByMapId.get(relation.prerequisiteCourseId); const target = courseByMapId.get(relation.dependentCourseId); return <tr key={relation.id}><td>{source?.course.code || "Sin código"} · {source?.course.name || "Curso no disponible"}</td><td>{target?.course.code || "Sin código"} · {target?.course.name || "Curso no disponible"}</td></tr>; })}</tbody></table> : <p>No hay prerrequisitos registrados.</p>}</section></main>;
}
