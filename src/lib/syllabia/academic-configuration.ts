import { prisma } from "../prisma.ts";
import { authorizeInstitutionalAction, requireInstitutionalProgramAction } from "../institutional-authorization.ts";
import type { Prisma } from "../../generated/prisma/client.ts";
import { assertSyllabiaMutationAllowed } from "./access.ts";

export const baseSyllabiaActivityTypes = [
  { baseCode: "CLASE_MAGISTRAL_PARTICIPATIVA", code: "EXD-01", label: "Clase Magistral Participativa", category: "Expositivas y Dialógicas", description: "Exposición estructurada del docente intercalada con preguntas socráticas, pausas de reflexión y micro-ejercicios para mantener la atención activa.", mainCompetence: "Comprensión conceptual y síntesis teórica." },
  { baseCode: "EXPOSICION_SUSTENTACION_ACTIVIDADES", code: "EXD-02", label: "Exposición y Sustentación de Actividades", category: "Expositivas y Dialógicas", description: "Presentación oral y defensa argumentada de avances, talleres o proyectos por parte de los estudiantes ante el docente y sus pares, con ronda de preguntas.", mainCompetence: "Comunicación oral, argumentación y dominio temático." },
  { baseCode: "DEMOSTRACION_PRACTICA_MODELADO", code: "EXD-03", label: "Demostración Práctica (Modelado)", category: "Expositivas y Dialógicas", description: "El docente ejecuta un procedimiento técnico o resolución de problema en vivo, verbalizando su razonamiento paso a paso.", mainCompetence: "Aprendizaje procedimental y análisis técnico." },
  { baseCode: "PANEL_CONFERENCIA_EXPERTOS", code: "EXD-04", label: "Panel o Conferencia de Expertos", category: "Expositivas y Dialógicas", description: "Intervención de profesionales del sector productivo o investigadores externos seguida de un foro de preguntas con los estudiantes.", mainCompetence: "Vinculación con la realidad profesional y actualización." },
  { baseCode: "APRENDIZAJE_BASADO_PROBLEMAS", code: "AA-01", label: "Aprendizaje Basado en Problemas (ABP)", category: "Aprendizaje Activo", description: "Se plantea un problema complejo y abierto antes de explicar la teoría; los equipos investigan qué necesitan saber para resolverlo.", mainCompetence: "Diagnóstico, autoaprendizaje y resolución de problemas." },
  { baseCode: "APRENDIZAJE_BASADO_PROYECTOS", code: "AA-02", label: "Aprendizaje Basado en Proyectos (ABPr)", category: "Aprendizaje Activo", description: "Diseño, planificación y construcción de un producto, sistema o solución tangible durante varias semanas integrando distintas áreas.", mainCompetence: "Gestión de proyectos, integración de saberes e innovación." },
  { baseCode: "METODO_DEL_CASO", code: "AA-03", label: "Método del Caso", category: "Aprendizaje Activo", description: "Análisis profundo de situaciones reales (empresariales, clínicas, jurídicas o técnicas) para diagnosticar causas y sustentar decisiones.", mainCompetence: "Toma de decisiones bajo incertidumbre y juicio crítico." },
  { baseCode: "AULA_INVERTIDA", code: "AA-04", label: "Aula Invertida (Flipped Classroom)", category: "Aprendizaje Activo", description: "Revisión autónoma de lecturas o videos fuera del aula, reservando la sesión presencial para talleres, debates y tutoría personalizada.", mainCompetence: "Autonomía, gestión del tiempo y aplicación práctica." },
  { baseCode: "APRENDIZAJE_COOPERATIVO_JIGSAW", code: "AA-05", label: "Aprendizaje Cooperativo (Técnica Jigsaw)", category: "Aprendizaje Activo", description: "Cada integrante se especializa en una subparte del tema, la valida con expertos de otros equipos y luego la enseña a su grupo base.", mainCompetence: "Interdependencia positiva y responsabilidad individual." },
  { baseCode: "APRENDIZAJE_BASADO_RETOS", code: "AA-06", label: "Aprendizaje Basado en Retos (Hackathons)", category: "Aprendizaje Activo", description: "Resolución intensiva y acotada en el tiempo de un desafío real propuesto por organizaciones o empresas, fomentando el prototipado rápido.", mainCompetence: "Agilidad, trabajo bajo presión y creatividad aplicada." },
  { baseCode: "INSTRUCCION_ENTRE_PARES", code: "AA-07", label: "Instrucción entre Pares (Peer Instruction)", category: "Aprendizaje Activo", description: "Ante una pregunta conceptual difícil, los alumnos votan individualmente, discuten su razonamiento con un compañero y vuelven a votar.", mainCompetence: "Razonamiento conceptual y persuasión lógica." },
  { baseCode: "CREACION_ARTICULOS_ACADEMICOS", code: "IE-01", label: "Creación de Artículos Académicos", category: "Investigación y Escritura", description: "Redacción de artículos científicos o de revisión bajo estándares editoriales (estructura IMRyD, normas IEEE o APA) con rigor metodológico.", mainCompetence: "Escritura científica, citación y rigor metodológico." },
  { baseCode: "SEMINARIO_INVESTIGATIVO", code: "IE-02", label: "Seminario Investigativo", category: "Investigación y Escritura", description: "Espacio horizontal donde los estudiantes preparan ponencias o relatorías críticas a partir de textos complejos y las someten al escrutinio colectivo.", mainCompetence: "Profundización teórica y cultura de crítica académica." },
  { baseCode: "ANALISIS_CRITICO_LITERATURA", code: "IE-03", label: "Análisis Crítico de Literatura (Journal Club)", category: "Investigación y Escritura", description: "Lectura guiada de artículos científicos recientes para evaluar su diseño metodológico, validez de datos, sesgos y aportes al campo.", mainCompetence: "Lectura crítica y alfabetización informacional." },
  { baseCode: "ENSAYO_ARGUMENTATIVO", code: "IE-04", label: "Ensayo Argumentativo", category: "Investigación y Escritura", description: "Desarrollo escrito de una tesis propia frente a un problema, respaldada con evidencia empírica y refutación de posturas divergentes.", mainCompetence: "Pensamiento estructurado y coherencia argumentativa." },
  { baseCode: "VIGILANCIA_TECNOLOGICA_ESTADO_ARTE", code: "IE-05", label: "Vigilancia Tecnológica y Estado del Arte", category: "Investigación y Escritura", description: "Búsqueda sistemática en bases de datos científicas y patentes para mapear tendencias, herramientas y vacíos de conocimiento.", mainCompetence: "Búsqueda avanzada y análisis de tendencias." },
  { baseCode: "DEBATE_ACADEMICO_ESTRUCTURADO", code: "PC-01", label: "Debate Académico Estructurado", category: "Pensamiento Crítico", description: "Confrontación formal de posturas opuestas sobre un tema controvertido exigiendo uso de evidencia empírica y refutación lógica.", mainCompetence: "Pensamiento crítico, oratoria y escucha activa." },
  { baseCode: "MAPAS_CONCEPTUALES_REDES_SEMANTICAS", code: "PC-02", label: "Mapas Conceptuales y Redes Semánticas", category: "Pensamiento Crítico", description: "Representación gráfica de relaciones jerárquicas entre conceptos mediante conectores lógicos para estructurar marcos teóricos complejos.", mainCompetence: "Organización cognitiva y síntesis visual." },
  { baseCode: "FOROS_DISCUSION_ASINCRONICOS", code: "PC-03", label: "Foros de Discusión Asincrónicos", category: "Pensamiento Crítico", description: "Debate escrito moderado en plataformas virtuales donde se exige fundamentar posturas con fuentes y replicar constructivamente a los pares.", mainCompetence: "Argumentación escrita y reflexión pausada." },
  { baseCode: "GAMIFICACION_JUEGOS_ROLES", code: "SP-01", label: "Gamificación y Juegos de Roles", category: "Simulación y Práctica", description: "Asunción de roles profesionales (auditores, jueces, gerentes, médicos) para negociar, diagnosticar o gestionar crisis en escenarios seguros.", mainCompetence: "Toma de perspectiva, empatía profesional y negociación." },
  { baseCode: "APRENDIZAJE_SERVICIO", code: "SP-02", label: "Aprendizaje Servicio (ApS)", category: "Simulación y Práctica", description: "Integración del currículo con el servicio comunitario aplicando competencias disciplinares para resolver necesidades reales de organizaciones externas.", mainCompetence: "Responsabilidad social y transferencia de conocimiento." },
  { baseCode: "SIMULACIONES_LABORATORIOS_VIRTUALES", code: "SP-03", label: "Simulaciones y Laboratorios Virtuales", category: "Simulación y Práctica", description: "Uso de software especializado o entornos controlados para manipular variables y observar consecuencias sin riesgos físicos o financieros.", mainCompetence: "Experimentación segura y análisis de escenarios." },
  { baseCode: "SALIDAS_CAMPO_VISITAS_TECNICAS", code: "SP-04", label: "Salidas de Campo y Visitas Técnicas", category: "Simulación y Práctica", description: "Observación directa en entornos productivos, industriales o comunitarios guiada por una ficha de análisis técnico estructurada.", mainCompetence: "Contrastación entre teoría y práctica real." },
  { baseCode: "CLINICAS_CONSULTORIOS_SUPERVISADOS", code: "SP-05", label: "Clínicas o Consultorios Supervisados", category: "Simulación y Práctica", description: "Atención de casos reales de usuarios externos bajo la supervisión directa de un docente especialista y estándares éticos profesionales.", mainCompetence: "Desempeño profesional y resolución en vivo." },
  { baseCode: "PORTAFOLIO_EVIDENCIAS", code: "ME-01", label: "Portafolio de Evidencias", category: "Metacognición y Evaluación", description: "Recopilación curada y reflexiva de entregas, borradores y autoevaluaciones que demuestra la evolución del aprendizaje en el semestre.", mainCompetence: "Autoevaluación y trazabilidad del progreso." },
  { baseCode: "EVALUACION_ENTRE_PARES", code: "ME-02", label: "Evaluación entre Pares (Peer Review)", category: "Metacognición y Evaluación", description: "Revisión crítica del trabajo de compañeros (textos, código, diseños) utilizando rúbricas analíticas para emitir retroalimentación.", mainCompetence: "Criterio de calidad y retroalimentación constructiva." },
  { baseCode: "BITACORAS_DIARIOS_REFLEXIVOS", code: "ME-03", label: "Bitácoras o Diarios Reflexivos", category: "Metacognición y Evaluación", description: "Registro periódico donde el estudiante documenta qué aprendió, qué dificultades enfrentó y qué estrategias usó para superarlas.", mainCompetence: "Metacognición y autorregulación del aprendizaje." },
  { baseCode: "CONTRATO_APRENDIZAJE", code: "ME-04", label: "Contrato de Aprendizaje", category: "Metacognición y Evaluación", description: "Acuerdo formal negociado entre docente y estudiante que define objetivos, recursos, evidencias y criterios de evaluación personalizados.", mainCompetence: "Corresponsabilidad y personalización formativa." },
] as const;

export type CurricularReferenceInput = {
  programId: number;
  type: "PEO" | "COMPETENCY" | "OA" | "RA" | "EVIDENCE" | "FRAMEWORK_CRITERION";
  code: string;
  title: string;
  titleEnglish?: string | null;
  scopeLabel?: string | null;
  origin?: "INSTITUTIONAL" | "PROGRAM" | "EXTERNAL" | "ACADEMIC_FRAMEWORK" | "LEGACY_UNCLASSIFIED";
  scope?: "INSTITUTION" | "FACULTY" | "PROGRAM" | "COURSE" | "DOCUMENT";
  externalCode?: string | null;
  frameworkId?: number | null;
  sourceUri?: string | null;
  sourceEvidence?: string | null;
  immutable?: boolean;
};

export type ExternalFrameworkManifest = {
  code: string;
  name: string;
  provider: string;
  version: string;
  sourceKind: "CONTROLLED_MANIFEST" | "OFFICIAL_PUBLICATION" | "VERIFIED_IMPORT";
  sourceUri?: string | null;
  evidence?: string | null;
  criteria: Array<{ code: string; title: string; externalCode?: string | null }>;
};

function clean(value: string, field: string) {
  const result = value.trim();
  if (!result) throw new Error(`El campo ${field} es obligatorio.`);
  return result;
}

async function audit(input: { actorId: number; institutionId: number; action: string; resourceType: string; resourceId?: string; result?: "SUCCESS" | "DENIED" | "ERROR"; changes?: Prisma.InputJsonValue }) {
  await prisma.auditEvent.create({ data: { actorId: input.actorId, institutionId: input.institutionId, action: input.action, resourceType: input.resourceType, resourceId: input.resourceId, result: input.result ?? "SUCCESS", changes: input.changes } });
}

async function auditDenied(userId: number, institutionId: number, resourceType: string, resourceId: string, reason: string) {
  await audit({ actorId: userId, institutionId, action: "ACADEMIC_CONFIGURATION_MUTATION_REJECTED", resourceType, resourceId, result: "DENIED", changes: { reason } });
}

export async function listCurricularReferences(userId: number, programId: number, includeInactive = false) {
  const context = await requireInstitutionalProgramAction(userId, programId, "curricular.read");
  const references = await prisma.curricularReference.findMany({
    where: { institutionId: context.institutionId, programId, ...(includeInactive ? {} : { isActive: true, status: { in: ["DRAFT", "PUBLISHED"] } }) },
    include: { framework: true, outgoingRelationships: { where: { status: "PUBLISHED" }, select: { id: true, toReferenceId: true, relationType: true, version: true } } },
    orderBy: [{ type: "asc" }, { code: "asc" }, { version: "desc" }],
  });
  await audit({ actorId: userId, institutionId: context.institutionId, action: "CURRICULAR_REFERENCES_READ", resourceType: "CurricularReference", changes: { programId, includeInactive } });
  return references;
}

export async function createCurricularReference(userId: number, input: CurricularReferenceInput) {
  await assertSyllabiaMutationAllowed(userId);
  const context = await requireInstitutionalProgramAction(userId, input.programId, "curricular.edit");
  const code = clean(input.code, "código");
  const title = clean(input.title, "texto");
  if (input.origin === "EXTERNAL" || input.origin === "ACADEMIC_FRAMEWORK" || input.immutable) throw new Error("Los marcos externos se cargan mediante un manifiesto controlado.");
  const latest = await prisma.curricularReference.findFirst({ where: { institutionId: context.institutionId, programId: input.programId, type: input.type, code }, orderBy: { version: "desc" }, select: { version: true } });
  const version = (latest?.version ?? 0) + 1;
  const reference = await prisma.curricularReference.create({ data: { institutionId: context.institutionId, programId: input.programId, type: input.type, code, title, titleEnglish: input.titleEnglish, scopeLabel: input.scopeLabel, origin: input.origin ?? (input.scope === "INSTITUTION" ? "INSTITUTIONAL" : "PROGRAM"), scope: input.scope ?? "PROGRAM", version, status: "DRAFT", externalCode: input.externalCode, frameworkId: input.frameworkId, sourceUri: input.sourceUri, sourceEvidence: input.sourceEvidence, immutable: false, createdById: userId } });
  await audit({ actorId: userId, institutionId: context.institutionId, action: "CURRICULAR_REFERENCE_CREATED", resourceType: "CurricularReference", resourceId: String(reference.id), changes: { programId: input.programId, type: input.type, code, version } });
  return reference;
}

export async function updateCurricularReference(userId: number, referenceId: number, input: Pick<CurricularReferenceInput, "title" | "titleEnglish" | "scopeLabel" | "sourceEvidence" | "sourceUri">) {
  await assertSyllabiaMutationAllowed(userId);
  const reference = await prisma.curricularReference.findUnique({ where: { id: referenceId }, select: { id: true, institutionId: true, programId: true, immutable: true, origin: true, frameworkId: true, status: true } });
  if (!reference) throw new Error("La referencia curricular no está disponible.");
  await authorizeInstitutionalAction(userId, "curricular.edit", { institutionId: reference.institutionId, programId: reference.programId });
  if (reference.immutable || reference.frameworkId || reference.origin === "EXTERNAL" || reference.origin === "ACADEMIC_FRAMEWORK") {
    await auditDenied(userId, reference.institutionId, "CurricularReference", String(referenceId), "referencia inmutable");
    throw new Error("La referencia externa es inmutable y solo puede consultarse.");
  }
  const title = clean(input.title, "texto");
  const updated = await prisma.curricularReference.update({ where: { id: referenceId }, data: { title, titleEnglish: input.titleEnglish, scopeLabel: input.scopeLabel, sourceEvidence: input.sourceEvidence, sourceUri: input.sourceUri } });
  await audit({ actorId: userId, institutionId: reference.institutionId, action: "CURRICULAR_REFERENCE_UPDATED", resourceType: "CurricularReference", resourceId: String(referenceId), changes: { version: reference.status } });
  return updated;
}

export async function setCurricularReferenceActive(userId: number, referenceId: number, isActive: boolean) {
  await assertSyllabiaMutationAllowed(userId);
  const reference = await prisma.curricularReference.findUnique({ where: { id: referenceId }, select: { id: true, institutionId: true, programId: true, immutable: true, origin: true, frameworkId: true } });
  if (!reference) throw new Error("La referencia curricular no está disponible.");
  await authorizeInstitutionalAction(userId, "curricular.edit", { institutionId: reference.institutionId, programId: reference.programId });
  const updated = await prisma.curricularReference.update({ where: { id: referenceId }, data: { isActive, status: isActive ? "PUBLISHED" : "RETIRED" } });
  await audit({ actorId: userId, institutionId: reference.institutionId, action: isActive ? "CURRICULAR_REFERENCE_ACTIVATED" : "CURRICULAR_REFERENCE_DEACTIVATED", resourceType: "CurricularReference", resourceId: String(referenceId), changes: { isActive, external: Boolean(reference.immutable || reference.frameworkId || reference.origin === "EXTERNAL" || reference.origin === "ACADEMIC_FRAMEWORK") } });
  return updated;
}

export async function retireCurricularReference(userId: number, referenceId: number) {
  await assertSyllabiaMutationAllowed(userId);
  const reference = await prisma.curricularReference.findUnique({ where: { id: referenceId }, select: { id: true, institutionId: true, programId: true, immutable: true, frameworkId: true, origin: true } });
  if (!reference) throw new Error("La referencia curricular no está disponible.");
  await authorizeInstitutionalAction(userId, "curricular.edit", { institutionId: reference.institutionId, programId: reference.programId });
  if (reference.immutable || reference.frameworkId || reference.origin === "EXTERNAL" || reference.origin === "ACADEMIC_FRAMEWORK") {
    await auditDenied(userId, reference.institutionId, "CurricularReference", String(referenceId), "referencia inmutable");
    throw new Error("La referencia externa no se puede desactivar.");
  }
  const updated = await prisma.curricularReference.update({ where: { id: referenceId }, data: { isActive: false, status: "RETIRED" } });
  await audit({ actorId: userId, institutionId: reference.institutionId, action: "CURRICULAR_REFERENCE_DEACTIVATED", resourceType: "CurricularReference", resourceId: String(referenceId) });
  return updated;
}

export async function importExternalFramework(userId: number, programId: number, manifest: ExternalFrameworkManifest) {
  await assertSyllabiaMutationAllowed(userId);
  const context = await requireInstitutionalProgramAction(userId, programId, "curricular.edit");
  const code = clean(manifest.code, "código del marco");
  const version = clean(manifest.version, "versión del marco");
  if (!manifest.criteria.length) throw new Error("El manifiesto debe contener al menos un criterio.");
  const existing = await prisma.externalFramework.findUnique({ where: { code_version: { code, version } } });
  const expected = manifest.criteria.map((item) => [item.code, item.title, item.externalCode ?? null]);
  const existingCriteria = existing ? await prisma.curricularReference.findMany({ where: { frameworkId: existing.id, type: "FRAMEWORK_CRITERION" }, orderBy: { code: "asc" }, select: { code: true, title: true, externalCode: true } }) : [];
  const actual = Array.from(new Map(existingCriteria.map((item) => [item.code, [item.code, item.title, item.externalCode ?? null] as const])).values());
  if (existing?.status === "PUBLISHED" && JSON.stringify(expected) !== JSON.stringify(actual)) {
    await auditDenied(userId, context.institutionId, "ExternalFramework", String(existing.id), "versión publicada alterada");
    throw new Error("Una versión publicada del marco no se puede sobrescribir.");
  }
  const framework = existing ?? await prisma.externalFramework.create({ data: { institutionId: null, code, name: clean(manifest.name, "nombre"), provider: clean(manifest.provider, "proveedor"), version, sourceKind: manifest.sourceKind, sourceUri: manifest.sourceUri, evidence: manifest.evidence, status: "PUBLISHED", immutable: true, createdById: userId } });
  for (const criterion of manifest.criteria) {
    await prisma.curricularReference.upsert({
      where: { programId_type_code_version: { programId, type: "FRAMEWORK_CRITERION", code: criterion.code, version: 1 } },
      create: { institutionId: context.institutionId, programId, type: "FRAMEWORK_CRITERION", code: criterion.code, title: criterion.title, frameworkCode: code, externalCode: criterion.externalCode, origin: "ACADEMIC_FRAMEWORK", scope: "PROGRAM", version: 1, status: "PUBLISHED", sourceUri: manifest.sourceUri, sourceEvidence: manifest.evidence, immutable: true, frameworkId: framework.id, createdById: userId },
      update: { frameworkId: framework.id, frameworkCode: code, sourceUri: manifest.sourceUri, sourceEvidence: manifest.evidence, immutable: true, origin: "ACADEMIC_FRAMEWORK", status: "PUBLISHED" },
    });
  }
  await audit({ actorId: userId, institutionId: context.institutionId, action: "EXTERNAL_FRAMEWORK_IMPORTED", resourceType: "ExternalFramework", resourceId: String(framework.id), changes: { code, version, criteria: manifest.criteria.length, idempotent: Boolean(existing) } });
  return framework;
}

export async function relateCurricularReferences(userId: number, input: { programId: number; fromReferenceId: number; toReferenceId: number; relationType: "SUPPORTS" | "SATISFIES" | "DEMONSTRATES" | "ALIGNS_WITH" | "CONTRIBUTES_TO" | "PREREQUISITE_FOR" }) {
  await assertSyllabiaMutationAllowed(userId);
  const context = await requireInstitutionalProgramAction(userId, input.programId, "curricular.edit");
  const references = await prisma.curricularReference.findMany({ where: { id: { in: [input.fromReferenceId, input.toReferenceId] }, institutionId: context.institutionId, programId: input.programId }, select: { id: true, type: true, immutable: true } });
  if (references.length !== 2) throw new Error("Las referencias de la relación no pertenecen al alcance autorizado.");
  const from = references.find((item) => item.id === input.fromReferenceId)!;
  const to = references.find((item) => item.id === input.toReferenceId)!;
  if (from.type === "FRAMEWORK_CRITERION" && to.type !== "RA") throw new Error("Un criterio de marco debe relacionarse con un resultado de aprendizaje.");
  const latest = await prisma.curricularReferenceRelationship.findFirst({ where: { programId: input.programId, fromReferenceId: input.fromReferenceId, toReferenceId: input.toReferenceId, relationType: input.relationType }, orderBy: { version: "desc" }, select: { version: true } });
  const relationship = await prisma.curricularReferenceRelationship.create({ data: { institutionId: context.institutionId, programId: input.programId, fromReferenceId: input.fromReferenceId, toReferenceId: input.toReferenceId, relationType: input.relationType, version: (latest?.version ?? 0) + 1, status: "PUBLISHED", immutable: from.immutable, createdById: userId } });
  await audit({ actorId: userId, institutionId: context.institutionId, action: "CURRICULAR_REFERENCE_RELATED", resourceType: "CurricularReferenceRelationship", resourceId: String(relationship.id), changes: { fromReferenceId: input.fromReferenceId, toReferenceId: input.toReferenceId, relationType: input.relationType, version: relationship.version } });
  return relationship;
}

export async function seedBaseSyllabiaActivityTypes(userId: number) {
  await assertSyllabiaMutationAllowed(userId);
  const strategyCodes = new Set(baseSyllabiaActivityTypes.map((type) => type.baseCode));
  await prisma.syllabiaActivityType.updateMany({
    where: { isBase: true, institutionId: null, baseCode: { notIn: [...strategyCodes] } },
    data: { status: "INACTIVE" },
  });
  for (const type of baseSyllabiaActivityTypes) {
    const existing = await prisma.syllabiaActivityType.findFirst({ where: { baseCode: type.baseCode, version: 1, institutionId: null } });
    if (existing) await prisma.syllabiaActivityType.update({ where: { id: existing.id }, data: { code: type.code, label: type.label, category: type.category, description: type.description, mainCompetence: type.mainCompetence, status: "ACTIVE", isBase: true } });
    else await prisma.syllabiaActivityType.create({ data: { baseCode: type.baseCode, code: type.code, label: type.label, category: type.category, description: type.description, mainCompetence: type.mainCompetence, version: 1, status: "ACTIVE", isBase: true, createdById: userId } });
  }
  return listSyllabiaActivityTypes(userId);
}

export async function listSyllabiaActivityTypes(userId: number, includeInactive = false) {
  const active = await prisma.userActiveContext.findUnique({ where: { userId }, select: { activeInstitutionId: true } });
  if (!active?.activeInstitutionId) throw new Error("Selecciona una IES activa antes de consultar actividades.");
  await authorizeInstitutionalAction(userId, "curricular.read", { institutionId: active.activeInstitutionId });
  const types = await prisma.syllabiaActivityType.findMany({ where: { OR: [{ isBase: true, institutionId: null }, { institutionId: active.activeInstitutionId }], ...(includeInactive ? {} : { status: "ACTIVE" }) }, orderBy: [{ label: "asc" }, { version: "desc" }] });
  await audit({ actorId: userId, institutionId: active.activeInstitutionId, action: "SYLLABIA_ACTIVITY_TYPES_READ", resourceType: "SyllabiaActivityType", changes: { includeInactive } });
  return types;
}

export async function personalizeSyllabiaActivityType(userId: number, input: { institutionId: number; baseCode: string; label: string; category?: string | null; description?: string | null; mainCompetence?: string | null; status?: "ACTIVE" | "INACTIVE" | "RETIRED" }) {
  await assertSyllabiaMutationAllowed(userId);
  await authorizeInstitutionalAction(userId, "curricular.edit", { institutionId: input.institutionId });
  const base = await prisma.syllabiaActivityType.findFirst({ where: { baseCode: input.baseCode, isBase: true, institutionId: null, status: "ACTIVE" }, orderBy: { version: "desc" } });
  if (!base) throw new Error("El tipo base de actividad no existe.");
  const latest = await prisma.syllabiaActivityType.findFirst({ where: { institutionId: input.institutionId, baseCode: input.baseCode }, orderBy: { version: "desc" } });
  const type = await prisma.syllabiaActivityType.create({ data: { institutionId: input.institutionId, baseCode: input.baseCode, code: base.code, label: clean(input.label, "estrategia"), category: input.category, description: input.description, mainCompetence: input.mainCompetence, version: (latest?.version ?? 0) + 1, status: input.status ?? "ACTIVE", isBase: false, replacesId: latest?.id, createdById: userId } });
  await audit({ actorId: userId, institutionId: input.institutionId, action: "SYLLABIA_ACTIVITY_TYPE_VERSIONED", resourceType: "SyllabiaActivityType", resourceId: String(type.id), changes: { baseCode: input.baseCode, version: type.version, status: type.status } });
  return type;
}

export async function saveSyllabiaActivity(userId: number, input: { definitionId: number; activityTypeId: number; name: string; description?: string | null; modality?: string | null; dedicationMinutes?: number | null; position: number; referenceIds?: number[] }) {
  await assertSyllabiaMutationAllowed(userId);
  const definition = await prisma.syllabiaCourseDefinition.findUnique({ where: { id: input.definitionId }, select: { id: true, institutionId: true, programId: true, courseId: true, status: true } });
  if (!definition) throw new Error("La definición de SyllabIA no está disponible.");
  if (definition.status === "PUBLISHED") throw new Error("Una definición publicada no se edita; crea una nueva versión.");
  await authorizeInstitutionalAction(userId, "curricular.edit", { institutionId: definition.institutionId, programId: definition.programId, courseId: definition.courseId });
  const type = await prisma.syllabiaActivityType.findFirst({ where: { id: input.activityTypeId, OR: [{ institutionId: definition.institutionId }, { isBase: true, institutionId: null }], status: "ACTIVE" } });
  if (!type) throw new Error("El tipo de actividad no existe, está inactivo o no pertenece a la IES.");
  const refs = input.referenceIds?.length ? await prisma.curricularReference.findMany({ where: { id: { in: input.referenceIds }, institutionId: definition.institutionId, programId: definition.programId, isActive: true, status: { in: ["DRAFT", "PUBLISHED"] } }, select: { id: true, type: true } }) : [];
  if (refs.length !== (input.referenceIds?.length ?? 0) || refs.some((ref) => !["RA", "EVIDENCE"].includes(ref.type))) throw new Error("La actividad solo puede relacionarse con RA o evidencias autorizadas.");
  const activity = await prisma.$transaction(async (tx) => {
    const result = await tx.syllabiaActivity.create({ data: { definitionId: definition.id, activityTypeId: type.id, activityTypeVersion: type.version, name: clean(input.name, "nombre"), description: input.description, modality: input.modality, dedicationMinutes: input.dedicationMinutes, position: input.position, references: { create: refs.map((ref) => ({ referenceId: ref.id, relationType: ref.type === "RA" ? "RA" : "EVIDENCE" })) } }, include: { references: true, activityType: true } });
    await tx.auditEvent.create({ data: { actorId: userId, institutionId: definition.institutionId, action: "SYLLABIA_ACTIVITY_CREATED", resourceType: "SyllabiaActivity", resourceId: String(result.id), result: "SUCCESS", changes: { definitionId: definition.id, activityTypeId: type.id, activityTypeVersion: type.version, referenceIds: refs.map((ref) => ref.id) } } });
    return result;
  });
  return activity;
}

async function authorizeActivity(userId: number, activityId: number) {
  await assertSyllabiaMutationAllowed(userId);
  const activity = await prisma.syllabiaActivity.findUnique({ where: { id: activityId }, include: { definition: { select: { id: true, institutionId: true, programId: true, courseId: true, status: true } } } });
  if (!activity) throw new Error("La actividad de SyllabIA no está disponible.");
  await authorizeInstitutionalAction(userId, "curricular.edit", { institutionId: activity.definition.institutionId, programId: activity.definition.programId, courseId: activity.definition.courseId });
  if (activity.definition.status === "PUBLISHED") throw new Error("Una definición publicada no se edita; crea una nueva versión.");
  return activity;
}

export async function listSyllabiaActivities(userId: number, definitionId: number) {
  const definition = await prisma.syllabiaCourseDefinition.findUnique({ where: { id: definitionId }, select: { id: true, institutionId: true, programId: true, courseId: true } });
  if (!definition) throw new Error("La definición de SyllabIA no está disponible.");
  await authorizeInstitutionalAction(userId, "curricular.read", { institutionId: definition.institutionId, programId: definition.programId, courseId: definition.courseId });
  return prisma.syllabiaActivity.findMany({ where: { definitionId }, orderBy: { position: "asc" }, include: { activityType: true, references: { include: { reference: true } } } });
}

export async function updateSyllabiaActivity(userId: number, activityId: number, input: Omit<Parameters<typeof saveSyllabiaActivity>[1], "definitionId">) {
  const existing = await authorizeActivity(userId, activityId);
  const type = await prisma.syllabiaActivityType.findFirst({ where: { id: input.activityTypeId, OR: [{ institutionId: existing.definition.institutionId }, { isBase: true, institutionId: null }], status: "ACTIVE" } });
  if (!type) throw new Error("El tipo de actividad no existe, está inactivo o no pertenece a la IES.");
  const references = input.referenceIds?.length ? await prisma.curricularReference.findMany({ where: { id: { in: input.referenceIds }, institutionId: existing.definition.institutionId, programId: existing.definition.programId, isActive: true, status: { in: ["DRAFT", "PUBLISHED"] } }, select: { id: true, type: true } }) : [];
  if (references.length !== (input.referenceIds?.length ?? 0) || references.some((ref) => !["RA", "EVIDENCE"].includes(ref.type))) throw new Error("La actividad solo puede relacionarse con RA o evidencias autorizadas.");
  const updated = await prisma.$transaction(async (tx) => {
    await tx.syllabiaActivityReference.deleteMany({ where: { activityId } });
    const result = await tx.syllabiaActivity.update({ where: { id: activityId }, data: { activityTypeId: type.id, activityTypeVersion: type.version, name: clean(input.name, "nombre"), description: input.description, modality: input.modality, dedicationMinutes: input.dedicationMinutes, position: input.position, references: { create: references.map((ref) => ({ referenceId: ref.id, relationType: ref.type === "RA" ? "RA" : "EVIDENCE" })) } }, include: { activityType: true, references: true } });
    await tx.auditEvent.create({ data: { actorId: userId, institutionId: existing.definition.institutionId, action: "SYLLABIA_ACTIVITY_UPDATED", resourceType: "SyllabiaActivity", resourceId: String(activityId), result: "SUCCESS", changes: { activityTypeId: type.id, activityTypeVersion: type.version, referenceIds: references.map((ref) => ref.id) } } });
    return result;
  });
  return updated;
}

export async function deleteSyllabiaActivity(userId: number, activityId: number) {
  const existing = await authorizeActivity(userId, activityId);
  await prisma.syllabiaActivity.update({ where: { id: activityId }, data: { status: "INACTIVE" } });
  await audit({ actorId: userId, institutionId: existing.definition.institutionId, action: "SYLLABIA_ACTIVITY_DEACTIVATED", resourceType: "SyllabiaActivity", resourceId: String(activityId) });
}
