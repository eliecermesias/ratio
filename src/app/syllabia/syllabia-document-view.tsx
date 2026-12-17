"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TrashIcon } from "@heroicons/react/24/outline";
import {
  deleteSyllabiaCourseDocument,
  updateSyllabiaCourseDocument,
} from "./document-actions";
import { normalizeSyllabiaElementCodes, type SyllabiaElementCode } from "@/lib/syllabia/elements";

type Row = {
  name?: string;
  description?: string;
  activity?: string;
  evaluation?: string;
  code?: string;
  week?: string;
  cut?: string;
  cutWeight?: string;
  objectiveCode?: string;
  relationKeys?: string[];
  subtopics?: Array<{ name?: string }>;
};
type AgendaRow = {
  classSession?: string;
  contents?: string;
  teacherStrategy?: string[];
  teacherHours?: string;
  studentStrategy?: string[];
  independentHours?: string;
  resources?: string;
  objectiveCodes?: string[];
  relationKeys?: string[];
};
type Definition = {
  id: number;
  version: number;
  status: string;
  content: unknown;
  entryProfile: unknown;
  exitProfile: unknown;
  masteryCriteria: unknown;
};
type DocumentReference = {
  id: number;
  type: string;
  code: string;
  title: string;
  titleEnglish?: string | null;
  scopeLabel?: string | null;
  scope?: string;
  origin?: string;
  version?: number;
  immutable?: boolean;
  isActive?: boolean;
  framework?: { code: string; version: string; name: string } | null;
};
type Document = {
  id: number;
  label: string;
  content: unknown;
  references: Array<{ reference: DocumentReference }>;
};
type Course = { name: string; code: string | null };
type StrategyType = { baseCode: string; code?: string | null; label: string };
type SpecificObjective = {
  code?: string;
  text?: string;
  competencyId?: string;
  outcomeId?: string;
  relationKeys?: string[];
};
function record(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
function rows(value: unknown): Row[] {
  return Array.isArray(value)
    ? value
        .filter((item) => item && typeof item === "object")
        .map((item) => {
          const row = item as Record<string, unknown>;
          return {
            name:
              typeof row.name === "string"
                ? row.name
                : typeof row.title === "string"
                  ? row.title
                  : "",
            description:
              typeof row.description === "string" ? row.description : "",
            activity: typeof row.activity === "string" ? row.activity : "",
            evaluation:
              typeof row.evaluation === "string" ? row.evaluation : "",
            code: typeof row.code === "string" ? row.code : "",
            week: typeof row.week === "string" ? row.week : "",
            cut:
              typeof row.cut === "string"
                ? row.cut
                : typeof row.cutNumber === "string"
                  ? row.cutNumber
                  : "",
            cutWeight:
              typeof row.cutWeight === "string"
                ? row.cutWeight
                : typeof row.weight === "string"
                  ? row.weight
                  : "",
            objectiveCode:
              typeof row.objectiveCode === "string" ? row.objectiveCode : "",
            relationKeys: Array.isArray(row.relationKeys)
              ? row.relationKeys.filter(
                  (relation): relation is string =>
                    typeof relation === "string",
                )
              : [],
            subtopics: Array.isArray(row.subtopics)
              ? row.subtopics
                  .filter(
                    (subtopic) => subtopic && typeof subtopic === "object",
                  )
                  .map((subtopic) => {
                    const child = subtopic as Record<string, unknown>;
                    return {
                      name:
                        typeof child.name === "string"
                          ? child.name
                          : typeof child.title === "string"
                            ? child.title
                            : "",
                    };
                  })
              : [],
          };
        })
    : [];
}
function listValue(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter(
        (item): item is string =>
          typeof item === "string" && item.trim().length > 0,
      )
    : typeof value === "string" && value.trim()
      ? value
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      : [];
}
function agendaRows(value: unknown): AgendaRow[] {
  return Array.isArray(value)
    ? value
        .filter((item) => item && typeof item === "object")
        .map((item) => {
          const row = item as Record<string, unknown>;
          return {
            classSession:
              typeof row.classSession === "string"
                ? row.classSession
                : typeof row.session === "string"
                  ? row.session
                  : typeof row.week === "string"
                    ? row.week
                    : "",
            contents:
              typeof row.contents === "string"
                ? row.contents
                : typeof row.content === "string"
                  ? row.content
                  : "",
            teacherStrategy: listValue(row.teacherStrategy),
            teacherHours:
              typeof row.teacherHours === "string" ? row.teacherHours : "",
            studentStrategy: listValue(row.studentStrategy),
            independentHours:
              typeof row.independentHours === "string"
                ? row.independentHours
                : "",
            resources: typeof row.resources === "string" ? row.resources : "",
            objectiveCodes: listValue(row.objectiveCodes),
            relationKeys: listValue(row.relationKeys),
          };
        })
    : [];
}
function specificObjectives(value: unknown): SpecificObjective[] {
  return Array.isArray(value)
    ? value
        .filter((item) => item && typeof item === "object")
        .map((item, index) => {
          const row = item as Record<string, unknown>;
          const competencyId =
            typeof row.competencyId === "string" ? row.competencyId : "";
          const outcomeId =
            typeof row.outcomeId === "string" ? row.outcomeId : "";
          const relationKeys = Array.isArray(row.relationKeys)
            ? row.relationKeys.filter(
                (relation): relation is string =>
                  typeof relation === "string" && relation.includes("/"),
              )
            : competencyId && outcomeId
              ? [`${competencyId}/${outcomeId}`]
              : [];
          return {
            code:
              typeof row.code === "string" && row.code.trim()
                ? row.code
                : `OE${index + 1}`,
            text: typeof row.text === "string" ? row.text : "",
            competencyId,
            outcomeId,
            relationKeys,
          };
        })
    : [];
}
function objectiveRelations(
  objective: SpecificObjective,
  content: Record<string, unknown>,
  references: DocumentReference[],
) {
  const configured = new Set(
    Array.isArray(content.competencyRaRelations)
      ? content.competencyRaRelations.flatMap((item) => {
          const relation =
            item && typeof item === "object"
              ? (item as Record<string, unknown>)
              : {};
          const competencyId = Number(relation.competencyId);
          const outcomeId = Number(relation.outcomeId);
          return Number.isInteger(competencyId) && Number.isInteger(outcomeId)
            ? [`${competencyId}/${outcomeId}`]
            : [];
        })
      : [],
  );
  const referenceCodes = new Map(
    references.map((reference) => [String(reference.id), reference.code]),
  );
  const keys = (objective.relationKeys ?? []).filter((key) =>
    configured.has(key),
  );
  return keys.map((key) => {
    const [competencyId, outcomeId] = key.split("/");
    return `${referenceCodes.get(competencyId) ?? competencyId} / ${referenceCodes.get(outcomeId) ?? outcomeId}`;
  });
}
function referenceById(references: DocumentReference[]) {
  return new Map(references.map((reference) => [reference.id, reference]));
}
function relationRows(value: unknown, references: DocumentReference[]) {
  const byId = referenceById(references);
  return Array.isArray(value)
    ? value
        .filter((item) => item && typeof item === "object")
        .map((item) => {
          const relation = item as Record<string, unknown>;
          return {
            competency: byId.get(Number(relation.competencyId)),
            outcome: byId.get(Number(relation.outcomeId)),
            source: relation,
          };
        })
        .filter((row) => row.competency || row.outcome)
    : [];
}
function learningOutcomeCode(code: string | undefined, fallback: unknown) {
  const candidate = code?.trim() || "";
  const match = candidate.match(/^RA[-_ ]?(\d+)$/i);
  if (match) return `RA${match[1].padStart(2, "0")}`;
  if (candidate) return candidate;
  const numericFallback = Number(fallback);
  return Number.isInteger(numericFallback) && numericFallback > 0 ? `RA${String(numericFallback).padStart(2, "0")}` : "RA—";
}
function OutcomeRelationsTable({ values, references, enabled = true }: { values: unknown; references: DocumentReference[]; enabled?: boolean }) {
  if (!enabled || !Array.isArray(values)) return null;
  const byId = referenceById(references);
  const relations = values.filter((item) => item && typeof item === "object").map((item) => {
    const relation = item as Record<string, unknown>;
    const reference = byId.get(Number(relation.referenceId));
    return { reference, level: typeof relation.level === "string" ? relation.level : "" };
  }).filter((item) => item.reference);
  if (!relations.length) return null;
  return <section className="syllabia-document-section"><h3>Relación del curso con los resultados de aprendizaje</h3><div className="syllabia-document-table-wrap"><table><thead><tr><th>Id RA</th><th>Resultado de aprendizaje</th><th>Nivel de relación</th></tr></thead><tbody>{relations.map(({ reference, level }, index) => <tr key={`${reference!.id}-${index}`}><td>{learningOutcomeCode(reference!.code, reference!.id)}</td><td>{reference!.title || "—"}</td><td>{level || "—"}</td></tr>)}</tbody></table></div></section>;
}
function EvaluationTable({
  values,
  references,
  enabled = true,
}: {
  values: Row[];
  references: DocumentReference[];
  enabled?: boolean;
}) {
  if (!enabled || !values.length) return null;
  const byId = referenceById(references);
  const code = (value: unknown) => {
    if (typeof value === "string" && value.includes("/")) {
      return value
        .split("/")
        .map((part) => byId.get(Number(part))?.code || part)
        .join("/");
    }
    const reference = byId.get(Number(value));
    return reference?.code || (typeof value === "string" ? value : "—");
  };
  return (
    <section className="syllabia-document-section">
      <h3>Criterios de evaluación</h3>
      <div className="syllabia-document-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Corte</th>
              <th>Corte %</th>
              <th>Actividad</th>
              <th>Fecha o semana</th>
              <th>Objetivo específico</th>
              <th>C/RA</th>
            </tr>
          </thead>
          <tbody>
            {values.map((row, index) => (
              <tr key={`${row.name}-${index}`}>
                <td>{row.cut || String(index + 1)}</td>
                <td>{row.cutWeight ? `${row.cutWeight}%` : "—"}</td>
                <td>{row.name || "—"}</td>
                <td>{row.week || "—"}</td>
                <td>{row.objectiveCode || "—"}</td>
                <td>{row.relationKeys?.map(code).join(", ") || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
function CompetencyRelationsTable({
  values,
  outcomeRelations,
  references,
  enabled = true,
}: {
  values: unknown;
  outcomeRelations: unknown;
  references: DocumentReference[];
  enabled?: boolean;
}) {
  const relations = relationRows(values, references);
  if (!enabled || !relations.length) return null;
  const levels = new Map(
    Array.isArray(outcomeRelations)
      ? outcomeRelations
          .filter((item) => item && typeof item === "object")
          .map((item) => {
            const relation = item as Record<string, unknown>;
            return [
              Number(relation.referenceId),
              typeof relation.level === "string" ? relation.level : "",
            ] as const;
          })
      : [],
  );
  return (
    <section className="syllabia-document-section">
      <h3>Competencias y resultados de aprendizaje</h3>
      <div className="syllabia-document-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Competencia</th>
              <th>Descripción de la competencia</th>
              <th>Resultado de aprendizaje</th>
              <th>Descripción del RA</th>
              <th>Nivel</th>
            </tr>
          </thead>
          <tbody>
            {relations.map((relation, index) => (
                <tr
                  key={`${relation.competency?.id}-${relation.outcome?.id}-${index}`}
                >
                  <td>{relation.competency?.code || "—"}</td>
                  <td>{relation.competency?.title || "—"}</td>
                  <td>{learningOutcomeCode(relation.outcome?.code, relation.outcome?.id)}</td>
                  <td>{relation.outcome?.title || "—"}</td>
                  <td>{levels.get(Number(relation.source.outcomeId)) || "—"}</td>
                </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
function text(value: unknown) {
  return typeof value === "string" ? value : "";
}
function hasMeaningfulValue(value: unknown): boolean {
  if (typeof value === "string") return value.replace(/<[^>]*>/g, "").trim().length > 0;
  if (Array.isArray(value)) return value.some(hasMeaningfulValue);
  if (value && typeof value === "object") return Object.entries(value as Record<string, unknown>).some(([key, child]) => !["id", "position", "status"].includes(key) && hasMeaningfulValue(child));
  return Boolean(value);
}
function display(value: unknown) {
  return typeof value === "string" || typeof value === "number"
    ? String(value)
    : "Sin información";
}
function RichText({ value }: { value: unknown }) {
  return (
    <div
      className="syllabia-document-rich-text"
      dangerouslySetInnerHTML={{
        __html:
          text(value) ||
          "<span class='syllabia-document-empty'>Sin información registrada</span>",
      }}
    />
  );
}
function SimpleTable({
  title,
  values,
  content,
  enabled = true,
}: {
  title: string;
  values: Row[];
  content?: boolean;
  enabled?: boolean;
}) {
  if (!enabled || !values.length) return null;
  return (
    <section className="syllabia-document-section">
      <h3>{title}</h3>
      <div className="syllabia-document-table-wrap">
        <table>
          <thead>
            <tr>
              <th>{content ? "Unidad / tema" : "Nombre"}</th>
              <th>{content ? "Subtemas" : "Descripción"}</th>
              {content && (
                <>
                  <th>Actividad</th>
                  <th>Evaluación / evidencia</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {values.map((row, index) => (
              <tr key={`${row.name}-${index}`}>
                <td>
                  {content
                    ? `Unidad ${index + 1}${row.name ? ` · ${row.name}` : ""}`
                    : row.name || "—"}
                </td>
                <td>
                  {content && row.subtopics?.length ? (
                    <ol className="syllabia-document-subtopics">
                      {row.subtopics.map((subtopic, subtopicIndex) => (
                        <li key={`${subtopic.name}-${subtopicIndex}`}>
                          {subtopic.name || "—"}
                        </li>
                      ))}
                    </ol>
                  ) : (
                    row.description || "—"
                  )}
                </td>
                {content && (
                  <>
                    <td>{row.activity || "—"}</td>
                    <td>{row.evaluation || "—"}</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
function strategyLabel(value: string, strategyTypes: StrategyType[]) {
  const strategy = strategyTypes.find((item) => item.baseCode === value || item.code === value || item.label === value);
  return strategy?.label ?? value;
}
function StrategyList({ values, strategyTypes }: { values?: string[]; strategyTypes: StrategyType[] }) {
  const items = (values ?? []).filter(Boolean).map((value) => strategyLabel(value, strategyTypes));
  return items.length ? <ul className="syllabia-document-strategy-list">{items.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul> : <span>—</span>;
}
function AgendaTable({ values, strategyTypes, enabled = true }: { values: AgendaRow[]; strategyTypes: StrategyType[]; enabled?: boolean }) {
  if (!enabled || !values.length) return null;
  return (
    <section className="syllabia-document-section">
      <h3>Agenda de trabajo</h3>
      <div className="syllabia-document-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Sesión</th>
              <th>Contenidos</th>
              <th>Acompañamiento presencial</th>
              <th>Horas de acompañamiento presencial</th>
              <th>Acompañamiento independiente</th>
              <th>Horas de acompañamiento independiente</th>
              <th>Recursos</th>
              <th>Objetivos / C/RA</th>
            </tr>
          </thead>
          <tbody>
            {values.map((row, index) => (
              <tr key={`${row.classSession}-${index}`}>
                <td>{row.classSession || `Semana ${index + 1}`}</td>
                <td>{row.contents || "—"}</td>
                <td>
                  <StrategyList values={row.teacherStrategy} strategyTypes={strategyTypes} />
                </td>
                <td>{row.teacherHours ? `${row.teacherHours} h` : "—"}</td>
                <td>
                  <StrategyList values={row.studentStrategy} strategyTypes={strategyTypes} />
                </td>
                <td>{row.independentHours ? `${row.independentHours} h` : "—"}</td>
                <td>{row.resources || "—"}</td>
                <td>
                  {[
                    ...(row.objectiveCodes ?? []),
                    ...(row.relationKeys ?? []),
                  ].join(", ") || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function SyllabiaDocumentView({
  course,
  document,
  programReferences = [],
  definition,
  strategyTypes = [],
  characterizationOnly = false,
  syllabiaElements,
  editable,
  onClose,
}: {
  course: Course;
  document: Document;
  programReferences?: DocumentReference[];
  definition: Definition | null;
  strategyTypes?: StrategyType[];
  characterizationOnly?: boolean;
  syllabiaElements?: unknown;
  editable: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(characterizationOnly);
  const [error, setError] = useState("");
  const documentContent = record(document.content);
  const characterization = record(documentContent.characterization);
  const content = definition ? record(definition.content) : {};
  const enabledElements = new Set(normalizeSyllabiaElementCodes(syllabiaElements));
  const enabled = (code: SyllabiaElementCode) => enabledElements.has(code);
  const fields = {
    formationLevel: text(characterization.formationLevel),
    courseNature: text(characterization.courseNature),
    habilitable: text(characterization.habilitable),
    minimumHabilitationGrade: text(characterization.minimumHabilitationGrade),
    homologable: text(characterization.homologable),
    modality: text(characterization.modality),
    teacherAccompanimentHours:
      display(characterization.teacherAccompanimentHours) === "Sin información"
        ? ""
        : display(characterization.teacherAccompanimentHours),
    independentWorkHours:
      display(characterization.independentWorkHours) === "Sin información"
        ? ""
        : display(characterization.independentWorkHours),
  };
  const form = (
    <>
      <div className="syllabia-characterization-grid">
        <label>
          Nivel de formación
          <select
            name="formationLevel"
            defaultValue={fields.formationLevel}
            required
          >
            <option value="">Selecciona</option>
            <option value="TECNICO">Técnico</option>
            <option value="TECNOLOGICO">Tecnológico</option>
            <option value="UNIVERSITARIO">Universitario</option>
            <option value="ESPECIALIZACION">Especialización</option>
            <option value="ESPECIALIZACION_MEDICA">
              Especialización médica
            </option>
            <option value="MAESTRIA">Maestría</option>
            <option value="DOCTORADO">Doctorado</option>
          </select>
        </label>
        <label>
          Carácter del curso
          <select
            name="courseNature"
            defaultValue={fields.courseNature}
            required
          >
            <option value="">Selecciona</option>
            <option value="OBLIGATORIO">Obligatorio</option>
            <option value="ELECTIVO">Electivo</option>
          </select>
        </label>
        <label>
          Habilitable
          <select name="habilitable" defaultValue={fields.habilitable} required>
            <option value="">Selecciona</option>
            <option value="SI">Sí</option>
            <option value="NO">No</option>
          </select>
        </label>
        <label>
          Nota mínima habilitable
          <input
            name="minimumHabilitationGrade"
            defaultValue={fields.minimumHabilitationGrade}
          />
        </label>
        <label>
          Homologable
          <select name="homologable" defaultValue={fields.homologable} required>
            <option value="">Selecciona</option>
            <option value="SI">Sí</option>
            <option value="NO">No</option>
          </select>
        </label>
        <label>
          Modalidad
          <select name="modality" defaultValue={fields.modality} required>
            <option value="">Selecciona</option>
            <option value="TEORICO">Teórico</option>
            <option value="TEORICO_PRACTICO">Teórico-práctico</option>
            <option value="PRACTICO">Práctico</option>
          </select>
        </label>
        <label>
          Horas con acompañamiento docente
          <input
            name="teacherAccompanimentHours"
            type="number"
            min="0"
            defaultValue={fields.teacherAccompanimentHours}
            required
          />
        </label>
        <label>
          Horas de trabajo independiente
          <input
            name="independentWorkHours"
            type="number"
            min="0"
            defaultValue={fields.independentWorkHours}
            required
          />
        </label>
      </div>
      <div className="curricia-modal-actions">
        <button
          className="button button-secondary"
          type="button"
          onClick={() => characterizationOnly ? onClose() : setEditing(false)}
        >
          Cancelar
        </button>
        <button className="button" type="submit">
          Aceptar
        </button>
      </div>
    </>
  );
  const sourceReferences = Array.from(
    new Map(
      [
        ...document.references.map(({ reference }) => reference),
        ...programReferences,
      ]
        .filter((reference) => reference.isActive !== false)
        .map((reference) => [reference.id, reference]),
    ).values(),
  );
  const peos = sourceReferences.filter((reference) => reference.type === "PEO" && hasMeaningfulValue(reference.code) && hasMeaningfulValue(reference.title));
  const frameworkReferences = sourceReferences.filter(
    (reference) => reference.type === "FRAMEWORK_CRITERION",
  );
  return (
    <div
      className="curricia-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="curricia-modal syllabia-document-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="syllabia-document-title"
      >
        <div className="curricia-modal-heading">
          <div>
            <p className="eyebrow">{characterizationOnly ? "SyllabIA · Caracterización del curso" : `${document.label} · Visor PDF`}</p>
            <h2 id="syllabia-document-title">{characterizationOnly ? `Caracterización · ${course.name}` : course.name}</h2>
          </div>
          <div className="syllabia-document-heading-actions">
            {!characterizationOnly && editable && (
              <button
                className="curricia-card-action curricia-card-action-primary syllabia-delete-action"
                type="button"
                onClick={async () => {
                  if (
                    !window.confirm(
                      "¿Eliminar este documento? Solo se puede eliminar si aún no tiene elementos de SyllabIA.",
                    )
                  )
                    return;
                  try {
                    const data = new FormData();
                    data.set("documentId", String(document.id));
                    await deleteSyllabiaCourseDocument(data);
                    onClose();
                    router.refresh();
                  } catch (caught) {
                    setError(
                      caught instanceof Error
                        ? caught.message
                        : "No fue posible eliminar el documento.",
                    );
                  }
                }}
                aria-label="Eliminar documento"
                title="Eliminar documento"
              >
                <TrashIcon aria-hidden="true" />
              </button>
            )}
            <button
              className="curricia-icon-button"
              type="button"
              aria-label="Cerrar documento consolidado"
              onClick={onClose}
            >
              ×
            </button>
          </div>
        </div>
        <p className="syllabia-modal-source">
          {course.code || "Sin código"} ·{" "}
          {definition
            ? `Syllabus v${definition.version}`
            : "Caracterización registrada"}
        </p>
        {error && (
          <div className="curricia-form-error" role="alert">
            {error}
          </div>
        )}
        {editing ? (
          <form
            action={async (data) => {
              try {
                setError("");
                data.set("documentId", String(document.id));
                await updateSyllabiaCourseDocument(data);
                if (characterizationOnly) onClose();
                else setEditing(false);
                router.refresh();
              } catch (caught) {
                setError(
                  caught instanceof Error
                    ? caught.message
                    : "No fue posible actualizar la caracterización.",
                );
              }
            }}
          >
            {form}
          </form>
        ) : (
          <>
            {!characterizationOnly && definition && (
              <div className="syllabia-pdf-viewer-shell">
                <iframe
                  title={`Visor PDF de ${course.name}`}
                  src={`/api/syllabia/definitions/${definition.id}/pdf#page=1&zoom=page-width&navpanes=0&view=FitH`}
                />
              </div>
            )}
            <div className="syllabia-document-body" hidden>
                <section className="syllabia-document-section">
                  <h3>Caracterización del curso</h3>
                  <dl className="syllabia-characterization-summary">
                    <div>
                      <dt>Nivel de formación</dt>
                      <dd>{display(characterization.formationLevel)}</dd>
                    </div>
                    <div>
                      <dt>Carácter</dt>
                      <dd>{display(characterization.courseNature)}</dd>
                    </div>
                    <div>
                      <dt>Habilitable</dt>
                      <dd>{display(characterization.habilitable)}</dd>
                    </div>
                    <div>
                      <dt>Nota mínima habilitable</dt>
                      <dd>
                        {display(characterization.minimumHabilitationGrade)}
                      </dd>
                    </div>
                    <div>
                      <dt>Homologable</dt>
                      <dd>{display(characterization.homologable)}</dd>
                    </div>
                    <div>
                      <dt>Modalidad</dt>
                      <dd>{display(characterization.modality)}</dd>
                    </div>
                    <div>
                      <dt>Acompañamiento docente</dt>
                      <dd>
                        {display(characterization.teacherAccompanimentHours)}{" "}
                        horas
                      </dd>
                    </div>
                    <div>
                      <dt>Trabajo independiente</dt>
                      <dd>
                        {display(characterization.independentWorkHours)} horas
                      </dd>
                    </div>
                  </dl>
                </section>
                {enabled("pendingRelations") && peos.length > 0 && (
                  <section className="syllabia-document-section">
                    <h3>Objetivos educacionales del programa</h3>
                    <div className="syllabia-document-table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>PEO Id</th>
                            <th>PEO Alcance</th>
                            <th>PEO</th>
                          </tr>
                        </thead>
                        <tbody>
                          {peos.map((reference) => (
                            <tr key={reference.id}>
                              <td>{reference.code}</td>
                              <td>
                                {reference.scopeLabel || reference.scope || "—"}
                              </td>
                              <td>{reference.title}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}
                {enabled("curricularRelations") && hasMeaningfulValue(content.competencyRaRelations) && <section className="syllabia-document-section">
                  <h3>Referencias curriculares fuente</h3>
                  <p className="syllabia-helper">
                    Estos textos, códigos y versiones son de solo lectura. Las
                    relaciones Competencia–RA se construyen desde la opción
                    “Competencias y Resultados de Aprendizaje”.
                  </p>
                  <ul className="syllabia-reference-list">
                    {sourceReferences.map((reference) => (
                      <li key={reference.id}>
                        <strong>{reference.code}</strong> · {reference.title} ·
                        v{reference.version ?? 1}
                        {reference.immutable ? " · bloqueada" : ""}
                      </li>
                    ))}
                    {sourceReferences.length === 0 && (
                      <li>No hay referencias curriculares asociadas.</li>
                    )}
                  </ul>
                  {frameworkReferences.length > 0 && (
                    <p className="syllabia-helper">
                      Marcos externos relacionados:{" "}
                      {frameworkReferences
                        .map(
                          (reference) =>
                            reference.framework?.code ?? reference.code,
                        )
                        .join(", ")}
                      . No se puede editar su contenido desde SyllabIA.
                    </p>
                  )}
                </section>}
                {definition ? (
                  <>
                    {enabled("description") && hasMeaningfulValue(content.description) && <section className="syllabia-document-section">
                      <h3>Descripción</h3>
                      <RichText value={content.description} />
                    </section>}
                    {enabled("justification") && hasMeaningfulValue(content.justification) && <section className="syllabia-document-section">
                      <h3>Justificación</h3>
                      <RichText value={content.justification} />
                    </section>}
                    {enabled("objectives") && hasMeaningfulValue(content.objectives) && specificObjectives(content.specificObjectives).some((objective) => hasMeaningfulValue(objective.text)) && <section className="syllabia-document-section">
                      <h3>Objetivos del curso</h3>
                      <RichText value={content.objectives} />
                      {specificObjectives(content.specificObjectives).some((objective) => hasMeaningfulValue(objective.text)) && (
                        <div className="syllabia-document-table-wrap">
                          <table>
                            <thead>
                              <tr>
                                <th>Código</th>
                                <th>Objetivo específico</th>
                                <th>Relación Competencia/RA</th>
                              </tr>
                            </thead>
                            <tbody>
                              {specificObjectives(content.specificObjectives).filter((objective) => hasMeaningfulValue(objective.text)).map((objective, index) => (
                                <tr key={`${objective.text}-${index}`}>
                                  <td>{objective.code || `OE${index + 1}`}</td>
                                  <td>{objective.text || "—"}</td>
                                  <td>
                                    {objectiveRelations(
                                      objective,
                                      content,
                                      sourceReferences,
                                    ).join(", ") || "—"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </section>}
                    <SimpleTable
                      title="Temas y subtemas"
                      values={rows(content.topics ?? content.units)}
                      content
                      enabled={enabled("topics") && hasMeaningfulValue(content.topics ?? content.units)}
                    />
                    <AgendaTable values={agendaRows(content.agenda)} strategyTypes={strategyTypes} enabled={enabled("agenda") && hasMeaningfulValue(content.agenda)} />
                    {enabled("methodologies") && typeof content.methodologies === "string" && content.methodologies.trim() ? (
                      <section className="syllabia-document-section">
                        <h3>Metodologías</h3>
                        <RichText value={content.methodologies} />
                      </section>
                    ) : (
                      <SimpleTable
                        title="Metodologías"
                        values={rows(content.methodologies)}
                        enabled={enabled("methodologies") && hasMeaningfulValue(content.methodologies)}
                      />
                    )}
                    <EvaluationTable
                      values={rows(content.evaluation)}
                      references={sourceReferences}
                      enabled={enabled("evaluation") && hasMeaningfulValue(content.evaluation)}
                    />
                    {enabled("resources") && typeof content.resources === "string" && content.resources.trim() ? (
                      <section className="syllabia-document-section">
                        <h3>Recursos y software</h3>
                        <RichText value={content.resources} />
                      </section>
                    ) : (
                      <SimpleTable
                        title="Recursos y software"
                        values={rows(content.resources)}
                        enabled={enabled("resources") && hasMeaningfulValue(content.resources)}
                      />
                    )}
                    <SimpleTable
                      title="Bibliografía"
                      values={rows(content.bibliography)}
                      enabled={enabled("bibliography") && hasMeaningfulValue(content.bibliography)}
                    />
                    <OutcomeRelationsTable
                      values={content.outcomeRelations}
                      references={sourceReferences}
                      enabled={enabled("curricularRelations") && hasMeaningfulValue(content.outcomeRelations)}
                    />
                    <CompetencyRelationsTable
                      values={content.competencyRaRelations}
                      outcomeRelations={content.outcomeRelations}
                      references={sourceReferences}
                      enabled={enabled("curricularRelations") && hasMeaningfulValue(content.competencyRaRelations)}
                    />
                    {enabled("entryProfile") && hasMeaningfulValue(definition.entryProfile) && <section className="syllabia-document-section">
                      <h3>Perfil de ingreso</h3>
                      <RichText value={definition.entryProfile} />
                    </section>}
                    {enabled("exitProfile") && hasMeaningfulValue(definition.exitProfile) && <section className="syllabia-document-section">
                      <h3>Perfil de salida</h3>
                      <RichText value={definition.exitProfile} />
                    </section>}
                    {enabled("policies") && hasMeaningfulValue(content.policies) && <section className="syllabia-document-section">
                      <h3>Políticas del curso</h3>
                      <RichText value={content.policies} />
                    </section>}
                    {enabled("masteryCriteria") && hasMeaningfulValue(definition.masteryCriteria) && <section className="syllabia-document-section">
                      <h3>Criterios de dominio</h3>
                      {typeof definition.masteryCriteria === "string" ? (
                        <RichText value={definition.masteryCriteria} />
                      ) : (
                        <pre className="syllabia-document-json">
                          {JSON.stringify(
                            definition.masteryCriteria ?? {},
                            null,
                            2,
                          )}
                        </pre>
                      )}
                    </section>}
                  </>
                ) : (
                  <p className="syllabia-document-empty">
                    Aún no se han agregado elementos al documento.
                  </p>
                )}
              </div>
          </>
        )}
      </div>
    </div>
  );
}
