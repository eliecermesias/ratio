"use client";

import { useMemo, useState } from "react";
import type { PlaneaIASyllabiaAgendaItem } from "@/lib/syllabia/contract";

type Proposal = {
  objective: string;
  sequence: Array<{
    order: number;
    activity: string;
    minutes: number;
    methodology: string;
  }>;
  materials: string[];
  formativeAssessment: string;
  constraints: string[];
};
type Generated = {
  sessionPlanId: number;
  proposal: { content: Proposal; provider: string; usedFallback: boolean };
};
type ResourceItem = {
  nameSnapshot: string;
  category:
    | "AMBIENT"
    | "LABORATORY"
    | "AUDIOVISUAL"
    | "SOFTWARE"
    | "INSTRUMENT"
    | "EQUIPMENT"
    | "SUPPLY";
  unit: string;
  quantity: number;
};
type MaterialDetail = {
  title: string;
  sourceUrl: string;
  provenance: string;
  license: string;
};

export function PlaneaIASessionPlanning({
  assignment,
  agenda,
  agendaStatus,
  generateProposal,
  approveProposal,
  createResourceRequest,
}: {
  assignment: {
    id: number | null;
    scheduleId: number | null;
    programId: number;
    courseId: number;
    academicPeriodId: number;
    courseLabel: string;
    periodLabel: string;
    groupCode: string | null;
  };
  agenda: PlaneaIASyllabiaAgendaItem[];
  agendaStatus: "DRAFT" | "PUBLISHED";
  generateProposal: (formData: FormData) => Promise<Generated>;
  approveProposal: (formData: FormData) => Promise<{ ok: boolean }>;
  createResourceRequest: (formData: FormData) => Promise<{ ok: boolean }>;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [duration, setDuration] = useState("90");
  const [sessionKey, setSessionKey] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [modality, setModality] = useState("Presencial");
  const [location, setLocation] = useState("");
  const [resources, setResources] = useState("");
  const [generated, setGenerated] = useState<Generated | null>(null);
  const [objective, setObjective] = useState("");
  const [assessment, setAssessment] = useState("");
  const [sequence, setSequence] = useState<Proposal["sequence"]>([]);
  const [materialDetails, setMaterialDetails] = useState<MaterialDetail[]>([]);
  const [justification, setJustification] = useState("");
  const [resourceItems, setResourceItems] = useState<ResourceItem[]>([]);
  const [resourceName, setResourceName] = useState("");
  const [resourceQuantity, setResourceQuantity] = useState("1");
  const [resourceUnit, setResourceUnit] = useState("unidad");
  const [resourceCategory, setResourceCategory] =
    useState<ResourceItem["category"]>("EQUIPMENT");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const selectableAgenda = useMemo(
    () => agenda.filter((item) => item.complete),
    [agenda],
  );
  const toggle = (id: string) =>
    setSelected((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  const runGeneration = async () => {
    setBusy(true);
    setMessage("");
    try {
      const form = new FormData();
      if (assignment.id) form.set("teachingAssignmentId", String(assignment.id));
      if (assignment.scheduleId) form.set("scheduleId", String(assignment.scheduleId));
      form.set("programId", String(assignment.programId));
      form.set("courseId", String(assignment.courseId));
      form.set("academicPeriodId", String(assignment.academicPeriodId));
      form.set("groupCode", assignment.groupCode ?? "");
      form.set("selectedAgendaItemIds", JSON.stringify(selected));
      form.set("durationMinutes", duration);
      form.set("sessionKey", sessionKey);
      form.set("modality", modality);
      form.set("location", location);
      form.set("resources", resources);
      const result = await generateProposal(form);
      setGenerated(result);
      setObjective(result.proposal.content.objective);
      setAssessment(result.proposal.content.formativeAssessment);
      setSequence(result.proposal.content.sequence);
      setMaterialDetails(
        result.proposal.content.materials.map((title) => ({
          title,
          sourceUrl: "",
          provenance: "Pendiente de consulta",
          license: "Pendiente de verificar",
        })),
      );
      setMessage("Propuesta generada como borrador editable.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "No fue posible generar la propuesta.",
      );
    } finally {
      setBusy(false);
    }
  };
  const approve = async () => {
    if (!generated) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.set("sessionPlanId", String(generated.sessionPlanId));
      form.set(
        "content",
        JSON.stringify({
          objective,
          sequence,
          materials: materialDetails
            .map((material) => material.title)
            .filter(Boolean),
          formativeAssessment: assessment,
          constraints: generated.proposal.content.constraints,
        }),
      );
      await approveProposal(form);
      setMessage("Plan aprobado por revisión humana.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "No fue posible guardar la revisión.",
      );
    } finally {
      setBusy(false);
    }
  };
  const addResource = () => {
    if (!resourceName.trim() || Number(resourceQuantity) <= 0) return;
    setResourceItems((current) => [
      ...current,
      {
        nameSnapshot: resourceName.trim(),
        category: resourceCategory,
        unit: resourceUnit.trim() || "unidad",
        quantity: Number(resourceQuantity),
      },
    ]);
    setResourceName("");
    setResourceQuantity("1");
  };
  const requestResources = async () => {
    if (!generated || !resourceItems.length || !justification.trim()) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.set("programId", String(assignment.programId));
      form.set("courseId", String(assignment.courseId));
      form.set("academicPeriodId", String(assignment.academicPeriodId));
      form.set("sessionPlanId", String(generated.sessionPlanId));
      form.set("justification", justification);
      form.set("items", JSON.stringify(resourceItems));
      await createResourceRequest(form);
      setMessage("Solicitud de recursos guardada como borrador.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "No fue posible guardar la solicitud.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <section
      className="planeaia-planning-workspace"
      aria-labelledby="planeaia-planning-title"
    >
      <div className="planeaia-planning-heading">
        <div>
          <p className="eyebrow">PlaneaIA · agenda SyllabIA</p>
          <h2 id="planeaia-planning-title">Planifica una sesión con temas de SyllabIA</h2>
          <p>
            {assignment.courseLabel} · {assignment.periodLabel}
            {assignment.groupCode ? ` · Grupo ${assignment.groupCode}` : ""}
          </p>
        </div>
        <span className="planeaia-source-badge">
          Fuente: SyllabIA {agendaStatus === "DRAFT" ? "· borrador" : "· publicada"}
        </span>
      </div>
      <div className="planeaia-planning-grid">
        <div className="planeaia-agenda-panel">
          <h3>Selecciona uno o varios temas</h3>
          <p className="planeaia-panel-helper">
            Los temas incompletos no se pueden asociar a la propuesta.
          </p>
          {selectableAgenda.length ? (
            <div className="planeaia-agenda-options">
              {selectableAgenda.map((item) => (
                <label key={item.id} className="planeaia-agenda-option">
                  <input
                    type="checkbox"
                    checked={selected.includes(item.id)}
                    onChange={() => toggle(item.id)}
                  />
                  <span>
                    <strong>
                      {item.sessionLabel || `Tema ${item.position}`}
                    </strong>
                    <small>
                      {item.topic}
                      {item.week ? ` · Semana ${item.week}` : ""}
                    </small>
                  </span>
                </label>
              ))}
            </div>
          ) : (
            <div className="planeaia-readonly-empty" role="status">
              No hay temas completos disponibles en esta agenda.
            </div>
          )}
          <div className="planeaia-planning-fields">
            <label>
              Duración (minutos)
              <input
                type="number"
                min="15"
                step="15"
                value={duration}
                onChange={(event) => setDuration(event.target.value)}
              />
            </label>
            <label>
              Identificador de sesión
              <input
                value={sessionKey}
                onChange={(event) => setSessionKey(event.target.value)}
              />
            </label>
            <label>
              Modalidad
              <select
                value={modality}
                onChange={(event) => setModality(event.target.value)}
              >
                <option>Presencial</option>
                <option>Virtual</option>
                <option>Híbrida</option>
              </select>
            </label>
            <label>
              Ambiente
              <input
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="Laboratorio, aula o enlace"
              />
            </label>
            <label className="planeaia-field-wide">
              Recursos ya disponibles
              <input
                value={resources}
                onChange={(event) => setResources(event.target.value)}
                placeholder="Software, instrumentos o materiales"
              />
            </label>
          </div>
          <button
            type="button"
            className="button button-primary"
            disabled={!selected.length || busy}
            onClick={runGeneration}
          >
            {busy ? "Procesando…" : "Generar propuesta editable"}
          </button>
        </div>
        {generated ? (
          <div className="planeaia-proposal-panel">
            <div className="planeaia-proposal-heading">
              <div>
                <h3>Propuesta editable</h3>
                <p>
                  <span className="planeaia-ai-badge">Sugerencia de IA</span>{" "}
                  Revisa antes de aprobar. Proveedor:{" "}
                  {generated.proposal.provider}
                  {generated.proposal.usedFallback ? " · respaldo técnico" : ""}
                </p>
              </div>
              <span className="planeaia-human-badge">
                Revisión docente pendiente
              </span>
            </div>
            <label>
              Objetivo de la sesión
              <textarea
                value={objective}
                onChange={(event) => setObjective(event.target.value)}
                rows={3}
              />
            </label>
            <h4>Secuencia de actividades</h4>
            {sequence.map((item, index) => (
              <div
                className="planeaia-sequence-row"
                key={`${item.order}-${index}`}
              >
                <input
                  type="number"
                  min="1"
                  value={item.minutes}
                  onChange={(event) =>
                    setSequence((current) =>
                      current.map((value, currentIndex) =>
                        currentIndex === index
                          ? { ...value, minutes: Number(event.target.value) }
                          : value,
                      ),
                    )
                  }
                  aria-label={`Minutos de actividad ${index + 1}`}
                />
                <input
                  value={item.activity}
                  onChange={(event) =>
                    setSequence((current) =>
                      current.map((value, currentIndex) =>
                        currentIndex === index
                          ? { ...value, activity: event.target.value }
                          : value,
                      ),
                    )
                  }
                  aria-label={`Actividad ${index + 1}`}
                />
              </div>
            ))}
            <label>
              Evaluación formativa
              <textarea
                value={assessment}
                onChange={(event) => setAssessment(event.target.value)}
                rows={3}
              />
            </label>
            <div>
              <h4>Materiales sugeridos</h4>
              <p className="planeaia-panel-helper">
                Los materiales generados requieren verificación de fuente,
                licencia y procedencia antes de compartirlos.
              </p>
              {materialDetails.map((material, index) => (
                <div
                  className="planeaia-material-card"
                  key={`${material.title}-${index}`}
                >
                  <label>
                    <span>Título</span>
                    <input
                      value={material.title}
                      onChange={(event) =>
                        setMaterialDetails((current) =>
                          current.map((value, currentIndex) =>
                            currentIndex === index
                              ? { ...value, title: event.target.value }
                              : value,
                          ),
                        )
                      }
                    />
                  </label>
                  <label>
                    <span>Fuente / enlace</span>
                    <input
                      type="url"
                      value={material.sourceUrl}
                      onChange={(event) =>
                        setMaterialDetails((current) =>
                          current.map((value, currentIndex) =>
                            currentIndex === index
                              ? { ...value, sourceUrl: event.target.value }
                              : value,
                          ),
                        )
                      }
                      placeholder="https://…"
                    />
                  </label>
                  <label>
                    <span>Licencia</span>
                    <input
                      value={material.license}
                      onChange={(event) =>
                        setMaterialDetails((current) =>
                          current.map((value, currentIndex) =>
                            currentIndex === index
                              ? { ...value, license: event.target.value }
                              : value,
                          ),
                        )
                      }
                    />
                  </label>
                  <label>
                    <span>Procedencia</span>
                    <input
                      value={material.provenance}
                      onChange={(event) =>
                        setMaterialDetails((current) =>
                          current.map((value, currentIndex) =>
                            currentIndex === index
                              ? { ...value, provenance: event.target.value }
                              : value,
                          ),
                        )
                      }
                    />
                  </label>
                  <span className="planeaia-unverified-badge">
                    Pendiente de verificar
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="button button-primary"
              disabled={busy}
              onClick={approve}
            >
              Revisar y aprobar plan
            </button>
            <div className="planeaia-resource-request">
              <h4>Solicitar recursos para esta sesión</h4>
              <div className="planeaia-resource-entry">
                <input
                  value={resourceName}
                  onChange={(event) => setResourceName(event.target.value)}
                  placeholder="Nombre del recurso"
                  aria-label="Nombre del recurso"
                />
                <input
                  type="number"
                  min="1"
                  value={resourceQuantity}
                  onChange={(event) => setResourceQuantity(event.target.value)}
                  aria-label="Cantidad"
                />
                <input
                  value={resourceUnit}
                  onChange={(event) => setResourceUnit(event.target.value)}
                  placeholder="Unidad"
                  aria-label="Unidad"
                />
                <select
                  value={resourceCategory}
                  onChange={(event) =>
                    setResourceCategory(
                      event.target.value as ResourceItem["category"],
                    )
                  }
                  aria-label="Categoría"
                >
                  <option value="AMBIENT">Ambiente</option>
                  <option value="LABORATORY">Laboratorio</option>
                  <option value="AUDIOVISUAL">Audiovisual</option>
                  <option value="SOFTWARE">Software</option>
                  <option value="INSTRUMENT">Instrumento</option>
                  <option value="EQUIPMENT">Equipo</option>
                  <option value="SUPPLY">Insumo</option>
                </select>
                <button type="button" className="button" onClick={addResource}>
                  Agregar
                </button>
              </div>
              {resourceItems.length ? (
                <ul>
                  {resourceItems.map((item, index) => (
                    <li key={`${item.nameSnapshot}-${index}`}>
                      {item.quantity} {item.unit} · {item.nameSnapshot}{" "}
                      <button
                        type="button"
                        className="planeaia-inline-remove"
                        onClick={() =>
                          setResourceItems((current) =>
                            current.filter(
                              (_, currentIndex) => currentIndex !== index,
                            ),
                          )
                        }
                      >
                        Quitar
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <label>
                Justificación
                <textarea
                  value={justification}
                  onChange={(event) => setJustification(event.target.value)}
                  rows={3}
                  placeholder="Explica la actividad y la necesidad académica"
                />
              </label>
              <button
                type="button"
                className="button"
                disabled={
                  busy || !resourceItems.length || !justification.trim()
                }
                onClick={requestResources}
              >
                Guardar solicitud de recursos
              </button>
            </div>
          </div>
        ) : (
          <div className="planeaia-proposal-empty" role="status">
            <strong>La propuesta aparecerá aquí.</strong>
            <p>
              Selecciona temas de SyllabIA y define las restricciones visibles
              de la sesión.
            </p>
          </div>
        )}
      </div>
      {message ? (
        <p className="planeaia-feedback" role="status">
          {message}
        </p>
      ) : null}
    </section>
  );
}
