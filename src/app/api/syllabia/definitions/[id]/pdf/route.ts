import PDFDocument from "pdfkit";
import { NextResponse } from "next/server";
import { requireCurriciaUser } from "@/lib/curricia/access";
import { getSyllabiaDefinitionContract } from "@/lib/syllabia/definitions";
import { prisma } from "@/lib/prisma";
import { normalizeSyllabiaElementCodes, normalizeSyllabiaElementOrder, type SyllabiaElementCode } from "@/lib/syllabia/elements";

export const runtime = "nodejs";

type JsonRecord = Record<string, unknown>;

function record(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value) ? value as JsonRecord : {};
}

function stripMarkup(value: unknown): string {
  if (typeof value !== "string") return typeof value === "number" || typeof value === "boolean" ? String(value) : "";
  return value.replace(/<br\s*\/?\>/gi, "\n").replace(/<\/(p|div|h[1-6]|li|tr)>/gi, "\n").replace(/<li[^>]*>/gi, "• ").replace(/<[^>]+>/g, "").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;/gi, "'").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

function text(value: unknown): string {
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return stripMarkup(value);
  if (Array.isArray(value)) return value.map((item) => text(item)).filter(Boolean).join("\n");
  return "";
}

function strategyListText(value: unknown, strategyTypes: Array<{ baseCode: string; code: string; label: string }>): string {
  const values = Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0) : typeof value === "string" ? value.split(",").map((item) => item.trim()).filter(Boolean) : [];
  return values.map((value) => `• ${strategyTypes.find((strategy) => strategy.baseCode === value || strategy.code === value || strategy.label === value)?.label ?? value}`).join("\n");
}

function rows(value: unknown): JsonRecord[] {
  return Array.isArray(value) ? value.filter((item): item is JsonRecord => Boolean(item && typeof item === "object" && !Array.isArray(item))) : [];
}

function hasMeaningfulValue(value: unknown): boolean {
  if (typeof value === "string") return stripMarkup(value).length > 0;
  if (Array.isArray(value)) return value.some((item) => hasMeaningfulValue(item));
  if (value && typeof value === "object") return Object.entries(value as JsonRecord).some(([key, child]) => !["id", "position", "status"].includes(key) && hasMeaningfulValue(child));
  return Boolean(value);
}

function meaningfulRows(value: unknown, ignoredKeys: string[] = []): JsonRecord[] {
  return rows(value).filter((item) => Object.entries(item).some(([key, child]) => !["id", "position", "status", ...ignoredKeys].includes(key) && hasMeaningfulValue(child)));
}

function addPdfContent(pdf: PDFKit.PDFDocument, courseName: string, courseCode: string | null, definition: JsonRecord, documentContent: JsonRecord, references: JsonRecord[], strategyTypes: Array<{ baseCode: string; code: string; label: string }>, enabledElements: Set<SyllabiaElementCode>, elementOrder: unknown) {
  const content = record(definition.content);
  const characterization = record(documentContent.characterization);
  const referenceById = new Map(references.map((reference) => [Number(reference.id), reference]));
  const margin = 48;
  const width = 595 - margin * 2;
  const orderedElements = normalizeSyllabiaElementOrder(elementOrder).filter((code) => enabledElements.has(code));

  const heading = (title: string) => {
    if (pdf.y > 710) pdf.addPage();
    pdf.moveDown(0.7).font("Helvetica-Bold").fontSize(12).fillColor("#163b63").text(title, { width });
    pdf.moveDown(0.2).strokeColor("#d7e2ed").moveTo(margin, pdf.y).lineTo(margin + width, pdf.y).stroke().moveDown(0.35);
    pdf.font("Helvetica").fontSize(9.5).fillColor("#1f2937");
  };
  const paragraph = (value: unknown) => {
    const valueText = text(value);
    if (!valueText) return;
    if (pdf.y > 735) pdf.addPage();
    pdf.font("Helvetica").fontSize(9.5).fillColor("#1f2937").text(valueText, { width, lineGap: 2, paragraphGap: 5 });
  };
  const keyValue = (label: string, value: unknown) => {
    const valueText = text(value);
    if (!valueText) return;
    pdf.font("Helvetica-Bold").fontSize(9.5).fillColor("#163b63").text(`${label}: `, { continued: true, width });
    pdf.font("Helvetica").fillColor("#1f2937").text(valueText, { width });
  };
  const renderTable = (title: string, headers: string[], tableRows: string[][], widths?: string[]) => {
    if (!tableRows.length) return;
    heading(title);
    const header = headers.map((headerText) => ({ text: headerText, type: "TH" as const, backgroundColor: "#163b63", textColor: "#ffffff", font: { family: "Helvetica-Bold", size: 8 } }));
    pdf.table({ data: [header, ...tableRows.map((row) => row.map((value) => ({ text: value || "—", font: { family: "Helvetica", size: 8 } })))], columnStyles: widths ?? headers.map(() => `${100 / headers.length}%`), defaultStyle: { padding: 4, borderColor: "#d7e2ed", textOptions: { lineGap: 1 } } });
    pdf.moveDown(0.35);
  };

  pdf.font("Helvetica-Bold").fontSize(20).fillColor("#12355b").text(courseName, { width });
  pdf.font("Helvetica").fontSize(10).fillColor("#52677d").text(`${courseCode || "Sin código"} · Documento de SyllabIA`, { width });
  pdf.moveDown(0.2).fontSize(9).text(`Syllabus v${text(definition.version) || "1"} · ${text(definition.status) || "Borrador"}`, { width });

  if (hasMeaningfulValue(characterization)) {
    heading("Caracterización del curso");
    keyValue("Nivel de formación", characterization.formationLevel);
    keyValue("Carácter", characterization.courseNature);
    keyValue("Habilitable", characterization.habilitable);
    keyValue("Nota mínima habilitable", characterization.minimumHabilitationGrade);
    keyValue("Homologable", characterization.homologable);
    keyValue("Modalidad", characterization.modality);
    keyValue("Acompañamiento docente", characterization.teacherAccompanimentHours);
    keyValue("Trabajo independiente", characterization.independentWorkHours);
  }

  const relationCode = (key: string) => {
    const [competencyId, outcomeId] = key.split("/");
    const competency = referenceById.get(Number(competencyId));
    const outcome = referenceById.get(Number(outcomeId));
    return competency && outcome ? `${text(competency.code)}/${text(outcome.code)}` : key;
  };
  const peos = references.filter((reference) => reference.type === "PEO" && text(reference.code) && text(reference.title));
  const specific = rows(content.specificObjectives).filter((objective) => text(objective.text));
  const topics = rows(content.topics ?? content.units).filter((topic) => text(topic.name ?? topic.title) || meaningfulRows(topic.subtopics).length > 0);
  const agenda = rows(content.agenda).filter((item) => [item.contents, item.teacherStrategy, item.teacherHours, item.studentStrategy, item.independentHours, item.resources, item.objectiveCodes, item.relationKeys].some(hasMeaningfulValue));
  const evaluation = meaningfulRows(content.evaluation, ["cut", "cutNumber"]);
  const bibliography = meaningfulRows(content.bibliography);
  const outcomeRelations = meaningfulRows(content.outcomeRelations).filter((relation) => Number.isInteger(Number(relation.referenceId)));
  const competencyRelations = meaningfulRows(content.competencyRaRelations).filter((relation) => Number.isInteger(Number(relation.competencyId)) && Number.isInteger(Number(relation.outcomeId)));

  const renderElement = (code: SyllabiaElementCode) => {
    if (code === "description" && text(content.description)) { heading("Descripción"); paragraph(content.description); return; }
    if (code === "justification" && text(content.justification)) { heading("Justificación"); paragraph(content.justification); return; }
    if (code === "pendingRelations" && peos.length) { renderTable("Objetivos educacionales del programa (PEO)", ["PEO Id", "PEO Alcance", "PEO"], peos.map((reference) => [text(reference.code), text(reference.scopeLabel ?? reference.scope), text(reference.title)]), ["14%", "22%", "64%"]); return; }
    if (code === "objectives" && specific.length && text(content.objectives)) {
      heading("Objetivo general");
      paragraph(content.objectives);
      renderTable("Objetivos específicos", ["Código", "Objetivo específico", "Relación C/RA"], specific.map((objective, index) => {
        const relationKeys = Array.isArray(objective.relationKeys) ? objective.relationKeys.map((item) => relationCode(String(item))).join(", ") : "";
        return [text(objective.code) || `OE${index + 1}`, text(objective.text), relationKeys];
      }), ["12%", "62%", "26%"]);
      return;
    }
    if (code === "topics" && topics.length) { renderTable("Temas y subtemas", ["Unidad", "Tema", "Subtemas"], topics.map((topic, index) => [`Unidad ${index + 1}`, text(topic.name ?? topic.title), rows(topic.subtopics).map((subtopic) => text(subtopic.name ?? subtopic.title)).filter(Boolean).join("\n")]), ["14%", "31%", "55%"]); return; }
    if (code === "agenda" && agenda.length) { renderTable("Agenda de trabajo", ["Sesión", "Contenidos", "Acompañamiento presencial", "Horas presenciales", "Acompañamiento independiente", "Horas independientes", "Recursos", "Objetivos / C/RA"], agenda.map((item, index) => {
      const objectiveCodes = Array.isArray(item.objectiveCodes) ? item.objectiveCodes.map((value) => text(value)).filter(Boolean).join(", ") : text(item.objectiveCodes);
      const relationKeys = Array.isArray(item.relationKeys) ? item.relationKeys.map((value) => relationCode(text(value))).filter(Boolean).join(", ") : text(item.relationKeys);
      return [text(item.classSession ?? item.session) || `Semana ${index + 1}`, text(item.contents), strategyListText(item.teacherStrategy, strategyTypes), text(item.teacherHours) ? `${text(item.teacherHours)} h` : "", strategyListText(item.studentStrategy, strategyTypes), text(item.independentHours) ? `${text(item.independentHours)} h` : "", text(item.resources), `${objectiveCodes}${objectiveCodes && relationKeys ? " · " : ""}${relationKeys}`];
    }), ["8%", "15%", "18%", "8%", "18%", "8%", "13%", "12%"]); return; }
    if (code === "methodologies" && text(content.methodologies)) { heading("Metodologías"); paragraph(content.methodologies); return; }
    if (code === "evaluation" && evaluation.length) { renderTable("Criterios de evaluación", ["Corte", "Corte %", "Actividad", "Fecha o semana", "Objetivo específico", "C/RA"], evaluation.map((item, index) => { const relationKeys = Array.isArray(item.relationKeys) ? item.relationKeys.map((relation) => relationCode(String(relation))).join(", ") : text(item.references); return [text(item.cut ?? item.cutNumber) || String(index + 1), text(item.cutWeight ?? item.weight), text(item.name ?? item.title), text(item.week), text(item.objectiveCode), relationKeys]; }), ["9%", "10%", "25%", "15%", "19%", "22%"]); return; }
    if (code === "resources" && text(content.resources)) { heading("Recursos y software"); paragraph(content.resources); return; }
    if (code === "bibliography" && bibliography.length) { renderTable("Bibliografía", ["Autor", "Título", "Año", "ISBN, DOI o URL"], bibliography.map((item) => [text(item.description), text(item.name ?? item.title), text(item.week), text(item.evaluation)]), ["24%", "34%", "12%", "30%"]); return; }
    if (code === "curricularRelations") {
      if (outcomeRelations.length) renderTable("Relación del curso con los resultados de aprendizaje", ["Código RA", "Resultado de aprendizaje", "Nivel"], outcomeRelations.map((relation) => { const reference = referenceById.get(Number(relation.referenceId)); return [text(reference?.code) || text(relation.referenceId), text(reference?.title), text(relation.level)]; }), ["16%", "68%", "16%"]);
      if (competencyRelations.length) renderTable("Competencias y resultados de aprendizaje", ["Competencia", "Descripción de la competencia", "Resultado de aprendizaje", "Descripción del RA"], competencyRelations.map((relation) => { const competency = referenceById.get(Number(relation.competencyId)); const outcome = referenceById.get(Number(relation.outcomeId)); return [text(competency?.code) || text(relation.competencyId), text(competency?.title), text(outcome?.code) || text(relation.outcomeId), text(outcome?.title)]; }), ["14%", "36%", "16%", "34%"]);
      return;
    }
    if (code === "entryProfile" && hasMeaningfulValue(definition.entryProfile)) { heading("Perfil de ingreso"); paragraph(definition.entryProfile); return; }
    if (code === "exitProfile" && hasMeaningfulValue(definition.exitProfile)) { heading("Perfil de salida"); paragraph(definition.exitProfile); return; }
    if (code === "masteryCriteria" && hasMeaningfulValue(definition.masteryCriteria)) { heading("Criterios de dominio para EvalIA"); paragraph(typeof definition.masteryCriteria === "string" ? definition.masteryCriteria : JSON.stringify(definition.masteryCriteria, null, 2)); return; }
    if (code === "policies" && text(content.policies)) { heading("Políticas del curso"); paragraph(content.policies); }
  };

  for (const code of orderedElements) renderElement(code);
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await requireCurriciaUser();
    const id = Number((await params).id);
    if (!Number.isInteger(id) || id < 1) return new NextResponse("Definición inválida", { status: 400 });
    const contract = await getSyllabiaDefinitionContract(userId, id);
    const sourceDocument = await prisma.courseCurricularDocument.findUnique({ where: { id: contract.definition.source.documentId }, select: { content: true } });
    const course = await prisma.academicCourseCatalog.findUnique({ where: { id: contract.definition.courseId }, select: { name: true, code: true } });
    const programConfiguration = await prisma.programCurricularConfiguration.findUnique({ where: { programId: contract.definition.programId }, select: { syllabiaElements: true, syllabiaElementOrder: true } });
    const strategyTypes = await prisma.syllabiaActivityType.findMany({ where: { OR: [{ institutionId: contract.definition.institutionId }, { institutionId: null, isBase: true }], status: "ACTIVE" }, select: { baseCode: true, code: true, label: true }, orderBy: { code: "asc" } });
    if (!course) return new NextResponse("Curso no encontrado", { status: 404 });
    const definition = contract.definition as unknown as JsonRecord;
    const chunks: Buffer[] = [];
    const pdf = new PDFDocument({ size: "A4", margin: 48, info: { Title: `SyllabIA · ${course.name}`, Author: "RATIO" } });
    const buffer = await new Promise<Buffer>((resolve, reject) => { pdf.on("data", (chunk: Buffer) => chunks.push(chunk)); pdf.on("end", () => resolve(Buffer.concat(chunks))); pdf.on("error", reject); addPdfContent(pdf, course.name, course.code, definition, record(sourceDocument?.content), contract.definition.references as unknown as JsonRecord[], strategyTypes, new Set(normalizeSyllabiaElementCodes(programConfiguration?.syllabiaElements)), programConfiguration?.syllabiaElementOrder); pdf.end(); });
    return new NextResponse(new Uint8Array(buffer), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="syllabia-${id}.pdf"`, "Cache-Control": "private, no-store" } });
  } catch (error) {
    return new NextResponse(error instanceof Error ? error.message : "No fue posible generar el PDF.", { status: 403 });
  }
}
