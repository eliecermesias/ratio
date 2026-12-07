export type DependencyEdge = { prerequisiteCourseId: number; dependentCourseId: number; dependencyType?: "PREREQUISITE" | "COREQUISITE" };

export function validateDependencyEdge(courseIds: Set<number>, edges: DependencyEdge[], prerequisiteCourseId: number, dependentCourseId: number, dependencyType: "PREREQUISITE" | "COREQUISITE" = "PREREQUISITE") {
  if (!courseIds.has(prerequisiteCourseId) || !courseIds.has(dependentCourseId)) throw new Error("Los cursos deben pertenecer a la misma malla.");
  if (prerequisiteCourseId === dependentCourseId) throw new Error("Un curso no puede ser prerrequisito de sí mismo.");
  if (dependencyType !== "PREREQUISITE") return;
  const outgoing = new Map<number, number[]>();
  for (const edge of edges) if ((edge.dependencyType ?? "PREREQUISITE") === "PREREQUISITE") outgoing.set(edge.prerequisiteCourseId, [...(outgoing.get(edge.prerequisiteCourseId) ?? []), edge.dependentCourseId]);
  const pending = [dependentCourseId];
  const visited = new Set<number>();
  while (pending.length) {
    const current = pending.pop();
    if (current === undefined || visited.has(current)) continue;
    visited.add(current);
    if (current === prerequisiteCourseId) throw new Error("La relación produciría un ciclo en la malla.");
    pending.push(...(outgoing.get(current) ?? []));
  }
}
