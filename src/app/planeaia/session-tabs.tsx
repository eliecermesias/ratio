"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PlaneaIAMarkdown, PlaneaIASessionChat, type SessionChatResult } from "./session-chat";

type AgendaItem = {
  id: string;
  position: number;
  sessionLabel: string;
  topic: string;
  week: number | null;
  complete: boolean;
  learningOutcomes: string[];
  activities: string[];
  resources: string[];
  teacherStrategy?: string[];
  studentStrategy?: string[];
  teacherHours?: number | null;
  independentHours?: number | null;
  objectiveCodes?: string[];
  relationKeys?: string[];
};

type SessionEvent = {
  id: string;
  title: string;
  programId?: number;
  courseId?: number;
  academicPeriodId?: number;
  scheduleId?: number;
  teachingAssignmentId?: number | null;
  planStatus?: string | null;
  deliveryStatus?: string | null;
  sessionPlanId?: number;
  sessionPlanContent?: Record<string, unknown>;
  sessionPlanAgendaItemIds?: string[];
  sessionPlanVersion?: number;
  sessionPlanSessionDate?: string | null;
  sessionPlanVersions?: Array<{
    id: number;
    version: number;
    status: string;
    content: Record<string, unknown>;
    agendaItemIds: string[];
    sessionDate?: string | null;
  }>;
  groupCode?: string | null;
  courseCode?: string;
  courseCredits?: number;
  agenda?: AgendaItem[];
  start: string;
  end?: string;
  description?: string;
  location?: string;
};

type SessionProposalContent = {
  objective: string;
  pedagogicalRationale?: string;
  sequence: Array<{
    order: number;
    phase?: string;
    activity: string;
    minutes: number;
    methodology: string;
  }>;
  materials: string[];
  formativeAssessment: string;
  teacherQuestions?: string[];
  studentEvidence?: string;
  differentiation?: string[];
  alternatives?: string[];
  constraints: string[];
  teacherDocumentation?: string;
  deliveryStatus?: string;
  deliveredAt?: string;
  deliveryEvidence?: string;
};

type SessionGenerationResult = {
  sessionPlanId: number;
  proposal: {
    content: SessionProposalContent;
    provider: string;
    usedFallback: boolean;
  };
};

function localDate(value: string) {
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

function dateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function mondayOf(date: Date) {
  const result = new Date(date);
  const day = result.getDay();
  result.setDate(result.getDate() - (day === 0 ? 6 : day - 1));
  return result;
}

function formatDate(value: string) {
  return localDate(value).toLocaleDateString("es-CO", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  });
}

function formatShortDate(value: string) {
  return localDate(value).toLocaleDateString("es-CO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatTime(value: string) {
  return localDate(value).toLocaleTimeString("es-CO", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function proposalContentText(content: SessionProposalContent) {
  return [
    content.pedagogicalRationale ? `## Fundamentación pedagógica\n\n${content.pedagogicalRationale}` : "",
    `## Objetivo\n\n${content.objective}`,
    content.sequence.length
      ? `## Secuencia didáctica\n\n${content.sequence.map((step) => `${step.order}. **${step.phase ?? "Actividad"}** — ${step.activity}  \n   *${step.minutes} min · ${step.methodology}*`).join("\n")}`
      : "",
    content.materials.length ? `## Materiales\n\n${content.materials.map((item) => `- ${item}`).join("\n")}` : "",
    content.formativeAssessment ? `## Evaluación formativa\n\n${content.formativeAssessment}` : "",
    content.teacherQuestions?.length ? `## Preguntas detonadoras\n\n${content.teacherQuestions.map((item) => `- ${item}`).join("\n")}` : "",
    content.studentEvidence ? `## Evidencia de aprendizaje\n\n${content.studentEvidence}` : "",
    content.differentiation?.length ? `## Diferenciación\n\n${content.differentiation.map((item) => `- ${item}`).join("\n")}` : "",
    content.alternatives?.length ? `## Alternativas\n\n${content.alternatives.map((item) => `- ${item}`).join("\n")}` : "",
    content.constraints.length ? `> **Restricciones:** ${content.constraints.join(" · ")}` : "",
  ].filter(Boolean).join("\n\n");
}

function proposalText(result: SessionGenerationResult | null) {
  return result ? proposalContentText(result.proposal.content) : "";
}

function AgendaCheckbox({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="planeaia-agenda-checkbox">
      <input
        type="checkbox"
        checked={checked}
        aria-label={label}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span aria-hidden="true" />
    </label>
  );
}

function AgendaTable({
  items,
  selectedIds,
  onToggle,
}: {
  items: AgendaItem[];
  selectedIds: string[];
  onToggle: (id: string, checked: boolean) => void;
}) {
  return (
    <div className="syllabia-table-scroll planeaia-inline-agenda-scroll">
      <table className="planeaia-agenda-detail-table">
        <caption className="sr-only">Agenda detallada de SyllabIA</caption>
        <thead>
          <tr>
            <th>Usar</th>
            <th>Semana / contenido</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>
                <AgendaCheckbox
                  checked={selectedIds.includes(item.id)}
                  label={`Usar ${item.topic}`}
                  onChange={(checked) => onToggle(item.id, checked)}
                />
              </td>
              <td>
                <strong>{item.week ? `Semana ${item.week}` : item.sessionLabel}</strong>
                <span>{item.topic || "Sin contenido"}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function weekLabel(key: string) {
  const start = localDate(key);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return `${start.toLocaleDateString("es-CO", { day: "2-digit", month: "short" })} – ${end.toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric" })}`;
}

export function PlaneaIASessionTabs({
  events,
  selectedPeriodLabel,
  defaultLocale,
  generateSessionProposal,
  approveSessionProposal,
  markSessionDelivered,
  createResourceRequest,
}: {
  events: SessionEvent[];
  selectedPeriodLabel?: string;
  defaultLocale?: string;
  generateSessionProposal?: (
    formData: FormData,
  ) => Promise<SessionGenerationResult>;
  approveSessionProposal?: (formData: FormData) => Promise<{ ok: boolean }>;
  markSessionDelivered?: (formData: FormData) => Promise<{ ok: boolean }>;
  createResourceRequest?: (formData: FormData) => Promise<{ ok: boolean }>;
}) {
  const [activeTab, setActiveTab] = useState<"agenda" | "preparation" | "planner">("planner");
  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id ?? "");
  const [selectedAgendaIds, setSelectedAgendaIds] = useState<string[]>([]);
  const [reviewPlanEvent, setReviewPlanEvent] = useState<SessionEvent | null>(null);
  const [reviewPlanVersionId, setReviewPlanVersionId] = useState<number | null>(null);
  const [deliveryEvidence, setDeliveryEvidence] = useState("");
  const [resourceJustification, setResourceJustification] = useState("");
  const [selectedResourceNames, setSelectedResourceNames] = useState<string[]>([]);
  const [reviewActionBusy, setReviewActionBusy] = useState(false);
  const [resourceRequestCreated, setResourceRequestCreated] = useState(false);
  const reviewPlanDialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  const selectedEvent = events.find((event) => event.id === selectedEventId) ?? events[0] ?? null;
  const selectedAgenda = selectedEvent?.agenda ?? [];
  const savedPlanContent = selectedEvent?.sessionPlanContent as SessionProposalContent | undefined;
  const existingPlan =
    selectedEvent?.planStatus === "APPROVED" &&
    selectedEvent.sessionPlanId &&
    savedPlanContent
      ? {
          sessionPlanId: selectedEvent.sessionPlanId,
          content: selectedEvent.sessionPlanContent as Record<string, unknown>,
          markdown: proposalContentText(savedPlanContent),
        }
      : undefined;
  const reviewPlanVersion = reviewPlanEvent?.sessionPlanVersions?.find((version) => version.id === reviewPlanVersionId)
    ?? (reviewPlanEvent?.sessionPlanContent
      ? {
          id: reviewPlanEvent.sessionPlanId ?? 0,
          version: reviewPlanEvent.sessionPlanVersion ?? 1,
          status: reviewPlanEvent.planStatus ?? "APPROVED",
          content: reviewPlanEvent.sessionPlanContent,
          agendaItemIds: reviewPlanEvent.sessionPlanAgendaItemIds ?? [],
          sessionDate: reviewPlanEvent.sessionPlanSessionDate ?? null,
        }
      : undefined);
  const reviewContent = reviewPlanVersion?.content as SessionProposalContent | undefined;
  const reviewAgenda = reviewPlanEvent?.agenda?.filter((item) => {
    const selectedIds = reviewPlanVersion?.agendaItemIds;
    return !selectedIds?.length || selectedIds.includes(item.id);
  }) ?? [];
  const reviewLearningOutcomes = Array.from(new Set(reviewAgenda.flatMap((item) => item.learningOutcomes ?? [])));
  const reviewCompetencies = Array.from(new Set(reviewAgenda.flatMap((item) => [...(item.relationKeys ?? []), ...(item.objectiveCodes ?? [])])));

  useEffect(() => {
    const dialog = reviewPlanDialogRef.current;
    if (!dialog) return;
    if (reviewPlanEvent && !dialog.open) dialog.showModal();
    if (!reviewPlanEvent && dialog.open) dialog.close();
  }, [reviewPlanEvent]);
  const today = dateKey(new Date());
  const weeks = useMemo(() => {
    const keys = new Set(
      events.map((event) => dateKey(mondayOf(localDate(event.start)))),
    );
    return Array.from(keys).sort();
  }, [events]);
  const [selectedWeek, setSelectedWeek] = useState(weeks[0] ?? "");
  const activeWeek = weeks.includes(selectedWeek) ? selectedWeek : weeks[0] ?? "";
  const weekEvents = events.filter(
    (event) => dateKey(mondayOf(localDate(event.start))) === activeWeek,
  );
  function chooseEvent(event: SessionEvent, tab: "agenda" | "preparation" = "agenda") {
    setSelectedEventId(event.id);
    setSelectedAgendaIds(
      event.planStatus === "APPROVED"
        ? (event.agenda ?? []).map((item) => item.id)
        : [],
    );
    setActiveTab(tab);
  }

  function openApprovedPlan(event: SessionEvent) {
    if (event.planStatus !== "APPROVED" || !event.sessionPlanContent) return;
    setReviewPlanEvent(event);
    setReviewPlanVersionId(event.sessionPlanId ?? event.sessionPlanVersions?.[0]?.id ?? null);
    setDeliveryEvidence(typeof event.sessionPlanContent.deliveryEvidence === "string" ? event.sessionPlanContent.deliveryEvidence : "");
    setResourceJustification("");
    setSelectedResourceNames(
      Array.isArray(event.sessionPlanContent.materials)
        ? event.sessionPlanContent.materials.filter((item): item is string => typeof item === "string")
        : [],
    );
    setResourceRequestCreated(false);
  }

  async function markReviewedSessionDelivered() {
    if (!markSessionDelivered || !reviewPlanVersion || reviewActionBusy) return;
    setReviewActionBusy(true);
    try {
      const form = new FormData();
      form.set("sessionPlanId", String(reviewPlanVersion.id));
      form.set("deliveryEvidence", deliveryEvidence.trim());
      await markSessionDelivered(form);
      setReviewPlanEvent((current) => current ? { ...current, sessionPlanContent: { ...(current.sessionPlanContent ?? {}), deliveryStatus: "DELIVERED", deliveryEvidence: deliveryEvidence.trim(), deliveredAt: new Date().toISOString() } } : current);
      router.refresh();
    } finally {
      setReviewActionBusy(false);
    }
  }

  function resourceCategory(name: string) {
    const normalized = name.toLocaleLowerCase("es-CO");
    if (normalized.includes("software") || normalized.includes("python") || normalized.includes("github")) return "SOFTWARE";
    if (normalized.includes("laboratorio") || normalized.includes("pytest")) return "LABORATORY";
    if (normalized.includes("video") || normalized.includes("audiovisual")) return "AUDIOVISUAL";
    return "SUPPLY";
  }

  async function requestPlanResources() {
    if (!createResourceRequest || !reviewPlanEvent || !reviewPlanVersion || !resourceJustification.trim() || !selectedResourceNames.length || reviewActionBusy) return;
    setReviewActionBusy(true);
    try {
      const form = new FormData();
      form.set("programId", String(reviewPlanEvent.programId ?? ""));
      form.set("courseId", String(reviewPlanEvent.courseId ?? ""));
      form.set("academicPeriodId", String(reviewPlanEvent.academicPeriodId ?? ""));
      form.set("sessionPlanId", String(reviewPlanVersion.id));
      form.set("justification", resourceJustification.trim());
      form.set("items", JSON.stringify(selectedResourceNames.map((name) => ({ nameSnapshot: name, category: resourceCategory(name), unit: "unidad", quantity: 1 }))));
      await createResourceRequest(form);
      setResourceRequestCreated(true);
    } finally {
      setReviewActionBusy(false);
    }
  }

  async function prepareSession(instruction: string): Promise<SessionChatResult> {
    if (!generateSessionProposal || !selectedEvent) throw new Error("La generación de sesiones no está disponible.");
    if (!selectedEvent.programId || !selectedEvent.courseId || !selectedEvent.academicPeriodId || !selectedEvent.scheduleId) {
      throw new Error("La sesión no tiene un contexto académico completo.");
    }
    const form = new FormData();
    if (selectedEvent.teachingAssignmentId) form.set("teachingAssignmentId", String(selectedEvent.teachingAssignmentId));
    form.set("scheduleId", String(selectedEvent.scheduleId));
    form.set("programId", String(selectedEvent.programId));
    form.set("courseId", String(selectedEvent.courseId));
    form.set("academicPeriodId", String(selectedEvent.academicPeriodId));
    form.set("groupCode", selectedEvent.groupCode ?? "");
    form.set("selectedAgendaItemIds", JSON.stringify(selectedAgendaIds));
    form.set("sessionKey", selectedEvent.id);
    form.set("sessionDate", selectedEvent.start.slice(0, 10));
    form.set("instruction", instruction);
    form.set("locale", defaultLocale === "en" ? "en" : "es-CO");
    const result = await generateSessionProposal(form);
    return { content: proposalText(result), provider: result.proposal.provider, usedFallback: result.proposal.usedFallback, sessionPlanId: result.sessionPlanId, proposalContent: result.proposal.content };
  }

  if (!events.length) {
    return (
      <section className="planeaia-session-tabs planeaia-proposal-empty" role="status">
        <strong>No hay sesiones programadas para este período.</strong>
        <p>Cuando el director de programa asigne un curso, podrás continuar aquí con su agenda y planeación asistida.</p>
      </section>
    );
  }

  return (
    <section className="planeaia-session-tabs" aria-labelledby="planeaia-session-tabs-title">
      <div className="planeaia-session-tabs-heading">
        <div>
          <p className="eyebrow">PlaneaIA · seguimiento docente</p>
          <h2 id="planeaia-session-tabs-title">Planeación de sesiones</h2>
          <p>Consulta la agenda de SyllabIA, prepara la sesión con IA y revisa la semana sin salir del módulo.</p>
        </div>
        <span className="planeaia-period-chip">{selectedPeriodLabel ?? "Período académico"}</span>
      </div>

      <div className="planeaia-session-tabs-list" role="tablist" aria-label="Planeación de sesiones">
        {([
          ["agenda", "Agenda SyllabIA"],
          ["preparation", "Preparar sesión"],
          ["planner", "Planeador semanal"],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={activeTab === value}
            className={activeTab === value ? "is-active" : undefined}
            onClick={() => setActiveTab(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === "agenda" ? (
        <div className="planeaia-session-tab-panel" role="tabpanel" aria-label="Agenda SyllabIA">
          <div className="planeaia-session-picker">
            <label>Sesión
              <select value={selectedEvent?.id ?? ""} onChange={(event) => chooseEvent(events.find((item) => item.id === event.target.value) ?? events[0])}>
                {events.map((event) => <option value={event.id} key={event.id}>{event.title} · {formatShortDate(event.start)} · {formatTime(event.start)}</option>)}
              </select>
            </label>
            <div className="planeaia-session-context"><strong>{selectedEvent?.title}</strong><span>{selectedEvent?.courseCode ?? "Sin código"} · {selectedEvent?.courseCredits ?? "—"} créditos</span></div>
          </div>
          <div className="syllabia-table-grid planeaia-inline-agenda">
            <div className="syllabia-table-grid-heading"><div><p className="eyebrow">Fuente SyllabIA</p><h3>Selecciona las temáticas</h3><p className="syllabia-helper">Las seleccionadas pasan al cuaderno de preparación.</p></div><span className="planeaia-selection-count">{selectedAgendaIds.length} seleccionadas</span></div>
            {selectedAgenda.length ? <AgendaTable items={selectedAgenda} selectedIds={selectedAgendaIds} onToggle={(id, checked) => setSelectedAgendaIds((current) => checked ? [...current, id] : current.filter((itemId) => itemId !== id))} /> : <div className="planeaia-readonly-empty"><strong>Esta sesión no tiene temáticas disponibles.</strong><p>La agenda de SyllabIA aparecerá cuando exista una agenda para el curso.</p></div>}
          </div>
        </div>
      ) : null}

      {activeTab === "preparation" ? (
        <div className="planeaia-session-tab-panel" role="tabpanel" aria-label="Preparar sesión">
          <div className="planeaia-class-plan-context"><strong>{selectedEvent?.title}</strong><span>Código: {selectedEvent?.courseCode ?? "Sin código"}</span><span>Créditos: {selectedEvent?.courseCredits ?? "—"}</span><span>{formatDate(selectedEvent?.start ?? "")}</span></div>
          <div className="planeaia-class-plan-layout planeaia-inline-plan-layout">
            <section className="planeaia-class-plan-agenda syllabia-table-grid" aria-labelledby="planeaia-inline-agenda-title"><div className="syllabia-table-grid-heading"><div><p className="eyebrow">Fuente SyllabIA</p><h3 id="planeaia-inline-agenda-title">Temáticas de esta sesión</h3><p className="syllabia-helper">Marca una o varias sesiones para preparar el plan.</p></div><span className="planeaia-selection-count">{selectedAgendaIds.length} seleccionadas</span></div><AgendaTable items={selectedAgenda} selectedIds={selectedAgendaIds} onToggle={(id, checked) => setSelectedAgendaIds((current) => checked ? [...current, id] : current.filter((itemId) => itemId !== id))} /></section>
            <PlaneaIASessionChat conversationKey={`${selectedEvent?.id ?? ""}-${selectedAgendaIds.join(",")}`} topics={selectedAgenda.filter((item) => selectedAgendaIds.includes(item.id)).map((item) => ({ id: item.id, topic: item.topic, week: item.week }))} initialPlan={existingPlan} onGenerate={prepareSession} approveProposal={approveSessionProposal} />
          </div>
        </div>
      ) : null}

      {activeTab === "planner" ? (
        <div className="planeaia-session-tab-panel" role="tabpanel" aria-label="Planeador semanal">
          <div className="planeaia-week-selector"><div><p className="eyebrow">Seguimiento de sesiones</p><h3>¿Qué semana quieres revisar?</h3></div><label>Semana<select value={activeWeek} onChange={(event) => setSelectedWeek(event.target.value)}>{weeks.map((week) => <option value={week} key={week}>{weekLabel(week)}</option>)}</select></label></div>
          <div className="planeaia-session-week-grid">{weekEvents.length ? weekEvents.map((event) => { const isPast = dateKey(localDate(event.start)) < today; const isDelivered = event.deliveryStatus === "DELIVERED"; const isPlanned = !isPast && event.planStatus === "APPROVED" && !isDelivered; return <article className={`planeaia-session-card ${isPast || isDelivered ? "is-completed" : isPlanned ? "is-planned" : "is-pending"}`} key={event.id}><div className="planeaia-session-card-top"><span className={`planeaia-session-status ${isPast || isDelivered ? "is-completed" : isPlanned ? "is-planned" : "is-pending"}`}>{isPast || isDelivered ? "Dictada" : isPlanned ? "Planeada" : "Pendiente"}</span><span>{formatShortDate(event.start)}</span></div><h4>{event.title}</h4><p>{event.courseCode ?? "Sin código"} · {formatTime(event.start)} – {formatTime(event.end ?? event.start)}</p><p>{event.groupCode ? `Grupo ${event.groupCode}` : "Sin grupo"}{event.location ? ` · ${event.location}` : ""}</p><button type="button" className="button button-secondary" onClick={() => isPlanned || isDelivered ? openApprovedPlan(event) : chooseEvent(event, isPast ? "agenda" : "preparation")}>{isPast ? "Ver agenda" : isDelivered ? "Ver plan" : isPlanned ? "Ver plan" : "Continuar preparación"}</button></article>; }) : <div className="planeaia-readonly-empty"><strong>No hay sesiones en esta semana.</strong><p>Selecciona otra semana del período académico.</p></div>}</div>
        </div>
      ) : null}

      <dialog
        ref={reviewPlanDialogRef}
        className="planeaia-approved-plan-dialog"
        aria-labelledby="planeaia-approved-plan-title"
        onCancel={(event) => {
          event.preventDefault();
          setReviewPlanEvent(null);
        }}
      >
        {reviewPlanEvent?.sessionPlanContent && reviewContent ? (
          <div className="planeaia-approved-plan-dialog-inner">
            <div className="planeaia-dialog-heading">
              <div>
                <p className="eyebrow">PlaneaIA · sesión planeada</p>
                <h2 id="planeaia-approved-plan-title">Plan de clase</h2>
                <p>Revisa la propuesta aprobada y la documentación adicional del docente.</p>
              </div>
              <button
                className="planeaia-dialog-close"
                type="button"
                aria-label="Cerrar plan de clase"
                onClick={() => setReviewPlanEvent(null)}
              >
                ×
              </button>
            </div>
            <div className="planeaia-approved-plan-modal-body">
              <div className="planeaia-approved-plan-context">
                <strong>{reviewPlanEvent.title}</strong>
                <span>{reviewPlanEvent.courseCode ?? "Sin código"} · {reviewPlanEvent.courseCredits ?? "—"} créditos</span>
              <span>{formatDate(reviewPlanVersion?.sessionDate ?? reviewPlanEvent.start)}</span>
                <span>{formatTime(reviewPlanEvent.start)} – {formatTime(reviewPlanEvent.end ?? reviewPlanEvent.start)}</span>
              <label className="planeaia-approved-plan-version">Versión
                <select value={String(reviewPlanVersion?.id ?? "")} onChange={(event) => setReviewPlanVersionId(Number(event.target.value))}>
                  {(reviewPlanEvent.sessionPlanVersions ?? (reviewPlanVersion ? [reviewPlanVersion] : [])).map((version) => <option value={version.id} key={version.id}>v{version.version} · {version.status === "APPROVED" ? "Aprobada" : version.status}</option>)}
                </select>
              </label>
              </div>
              <div className="planeaia-approved-plan-body">
                <section className="planeaia-approved-plan-section" aria-labelledby="planeaia-approved-plan-content-title">
                  <p className="eyebrow">Propuesta aprobada</p>
                  <h3 id="planeaia-approved-plan-content-title">Plan de clase</h3>
                  <PlaneaIAMarkdown text={proposalContentText(reviewContent)} />
                </section>
                <aside className="planeaia-approved-plan-sidebar">
                  <section className="planeaia-approved-plan-section" aria-labelledby="planeaia-approved-plan-agenda-title">
                    <p className="eyebrow">Fuente SyllabIA</p>
                    <h3 id="planeaia-approved-plan-agenda-title">Agenda vinculada</h3>
                    {reviewAgenda.length ? (
                      <div className="planeaia-approved-plan-agenda-list">
                        {reviewAgenda.map((item) => (
                          <article key={item.id}>
                            <strong>{item.week ? `Semana ${item.week}` : item.sessionLabel}</strong>
                            <span>{item.topic}</span>
                          </article>
                        ))}
                      </div>
                    ) : <p>No hay temáticas de agenda registradas.</p>}
                  </section>
                  <section className="planeaia-approved-plan-section" aria-labelledby="planeaia-approved-plan-ra-title">
                    <p className="eyebrow">Alineación curricular</p>
                    <h3 id="planeaia-approved-plan-ra-title">RA y competencias</h3>
                    {reviewLearningOutcomes.length ? <div className="planeaia-approved-plan-list"><strong>Resultados de aprendizaje</strong><ul>{reviewLearningOutcomes.map((item) => <li key={item}>{item}</li>)}</ul></div> : null}
                    {reviewCompetencies.length ? <div className="planeaia-approved-plan-list"><strong>Competencias / códigos</strong><div className="planeaia-approved-plan-tags">{reviewCompetencies.map((item) => <span key={item}>{item}</span>)}</div></div> : null}
                    {!reviewLearningOutcomes.length && !reviewCompetencies.length ? <p>No hay RA o competencias registradas en la agenda.</p> : null}
                  </section>
                  <section className="planeaia-approved-plan-section" aria-labelledby="planeaia-approved-plan-evaluation-title">
                    <p className="eyebrow">Seguimiento</p>
                    <h3 id="planeaia-approved-plan-evaluation-title">Evaluación</h3>
                    <p>{reviewContent.formativeAssessment || "No se registró una evaluación formativa."}</p>
                  </section>
                  <section className="planeaia-approved-plan-section is-additional" aria-labelledby="planeaia-approved-plan-additional-title">
                    <p className="eyebrow">Registro del docente</p>
                    <h3 id="planeaia-approved-plan-additional-title">¿Qué más vamos a hacer?</h3>
                    <p>
                      {typeof reviewContent.teacherDocumentation === "string" && reviewContent.teacherDocumentation.trim()
                        ? reviewContent.teacherDocumentation
                        : "No se registraron actividades adicionales para esta sesión."}
                    </p>
                  </section>
                  <section className="planeaia-approved-plan-section" aria-labelledby="planeaia-approved-plan-resources-title">
                    <p className="eyebrow">Gestión de recursos</p>
                    <h3 id="planeaia-approved-plan-resources-title">Solicitar materiales</h3>
                    {Array.isArray(reviewContent.materials) && reviewContent.materials.length ? (
                      <div className="planeaia-approved-plan-resource-options">
                        {reviewContent.materials.map((material) => <label key={material}><input type="checkbox" checked={selectedResourceNames.includes(material)} onChange={(event) => setSelectedResourceNames((current) => event.target.checked ? [...new Set([...current, material])] : current.filter((item) => item !== material))} /> <span>{material}</span></label>)}
                      </div>
                    ) : <p>No hay materiales sugeridos para solicitar.</p>}
                    <textarea rows={3} value={resourceJustification} onChange={(event) => setResourceJustification(event.target.value)} placeholder="Justifica la solicitud de materiales o recursos…" />
                    <button className="button button-secondary" type="button" disabled={!createResourceRequest || !selectedResourceNames.length || !resourceJustification.trim() || resourceRequestCreated || reviewActionBusy} onClick={() => void requestPlanResources()}>{resourceRequestCreated ? "Solicitud creada" : reviewActionBusy ? "Guardando…" : "Crear solicitud de recursos"}</button>
                  </section>
                  <section className="planeaia-approved-plan-section" aria-labelledby="planeaia-approved-plan-delivery-title">
                    <p className="eyebrow">Cierre de la sesión</p>
                    <h3 id="planeaia-approved-plan-delivery-title">Registrar sesión dictada</h3>
                    <textarea rows={3} value={deliveryEvidence} onChange={(event) => setDeliveryEvidence(event.target.value)} placeholder="Evidencia, observaciones o acuerdos posteriores…" disabled={reviewContent.deliveryStatus === "DELIVERED" || reviewActionBusy} />
                    <button className="button" type="button" disabled={!markSessionDelivered || reviewContent.deliveryStatus === "DELIVERED" || reviewActionBusy} onClick={() => void markReviewedSessionDelivered()}>{reviewContent.deliveryStatus === "DELIVERED" ? "Sesión dictada" : reviewActionBusy ? "Guardando…" : "Marcar como dictada"}</button>
                  </section>
                </aside>
              </div>
            </div>
            <div className="planeaia-approved-plan-modal-footer">
              <button className="button button-secondary" type="button" onClick={() => { setReviewPlanEvent(null); }}>Cerrar</button>
              <button className="button button-secondary" type="button" onClick={() => { setReviewPlanEvent(null); chooseEvent(reviewPlanEvent, "preparation"); }}>Editar en chat</button>
            </div>
          </div>
        ) : null}
      </dialog>
    </section>
  );
}
