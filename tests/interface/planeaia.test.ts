import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../../src/app/planeaia/", import.meta.url);

test("PlaneaIA ofrece agenda, selección accesible y propuesta editable", async () => {
  const [calendar, planning, page, agendaService, styles] = await Promise.all([
    readFile(new URL("planeaia-calendar.tsx", root), "utf8"),
    readFile(new URL("session-planning.tsx", root), "utf8"),
    readFile(new URL("page.tsx", root), "utf8"),
    readFile(
      new URL("../../src/lib/planeaia/agenda-service.ts", import.meta.url),
      "utf8",
    ),
    readFile(new URL("../globals.css", root), "utf8"),
  ]);
  assert.match(calendar, /<dialog/);
  assert.match(calendar, /aria-haspopup="dialog"/);
  assert.match(styles, /prefers-reduced-motion/);
  assert.match(planning, /type="checkbox"/);
  assert.match(planning, /aria-label=\{`Actividad/);
  assert.match(planning, /Fuente: SyllabIA/);
  assert.match(planning, /agendaStatus/);
  assert.match(planning, /Sugerencia de IA/);
  assert.match(planning, /Revisión docente pendiente/);
  assert.match(page, /CurriciaProgramSelector/);
  assert.match(page, /selectedProgram/);
  assert.match(page, /status: "CURRENT"/);
  assert.match(page, /Los borradores no se pueden utilizar/);
  assert.match(agendaService, /status: "CURRENT"/);
  assert.match(agendaService, /sourceMapVersion !== publishedMap.version/);
  assert.match(styles, /min-height: 44px/);
  assert.match(styles, /@media \(max-width: 560px\)/);
});

test("los tableros directivos no exponen controles de mutación", async () => {
  const [programming, resources] = await Promise.all([
    readFile(new URL("programacion-table.tsx", root), "utf8"),
    readFile(new URL("recursos/resource-table.tsx", root), "utf8"),
  ]);
  assert.match(programming, /modo lectura/);
  assert.match(resources, /modo lectura/);
  assert.doesNotMatch(resources, /Aprobar|Rechazar|Reservar/);
});

test("PlaneaIA integra inventario y programación desde la malla publicada", async () => {
  const [page, inventory, planner, service, schema, calendar, sessionTabs, styles] =
    await Promise.all([
      readFile(new URL("page.tsx", root), "utf8"),
      readFile(new URL("inventory-management.tsx", root), "utf8"),
      readFile(new URL("weekly-schedule-planner.tsx", root), "utf8"),
      readFile(
        new URL("../../src/lib/planeaia/schedule-service.ts", import.meta.url),
        "utf8",
      ),
      readFile(new URL("../../prisma/schema.prisma", import.meta.url), "utf8"),
      readFile(new URL("planeaia-calendar.tsx", root), "utf8"),
      readFile(new URL("session-tabs.tsx", root), "utf8"),
      readFile(new URL("../globals.css", root), "utf8"),
    ]);
  assert.match(page, /PlaneaIAInventoryManagement/);
  assert.match(page, /PlaneaIAWeeklySchedulePlanner/);
  assert.match(page, /isTeacherProfile/);
  assert.match(page, /!platformOperator && Boolean\(teacherMembership\)/);
  assert.match(page, /!isTeacherProfile \?/);
  assert.match(page, /teacherId: userId/);
  assert.match(page, /canManageTeacherScheduling/);
  assert.match(inventory, /Espacios académicos/);
  assert.match(inventory, /Filtrar espacios por edificio/);
  assert.match(inventory, /Filtrar espacios por categoría/);
  assert.match(inventory, /planeaia-inventory-filter-row/);
  assert.match(inventory, /SPORTS/);
  assert.match(inventory, /Cancha/);
  assert.match(inventory, /Recursos/);
  assert.match(inventory, /planeaia-resource-table/);
  assert.match(inventory, /AUDIOVISUAL/);
  assert.doesNotMatch(planner, /Actualizar docentes disponibles/);
  assert.match(planner, /Edificio/);
  assert.match(planner, /Enlace de la sesión/);
  assert.match(planner, /sessionLink/);
  assert.match(planner, /Cancelar/);
  assert.match(service, /sessionLink/);
  assert.match(schema, /sessionLink/);
  assert.match(planner, /onDoubleClick/);
  assert.match(planner, /Semana genérica/);
  assert.match(planner, /academicPeriodId/);
  assert.match(planner, /planeaia-week-event-remove/);
  assert.match(planner, /groupDaySchedules/);
  assert.match(planner, /planeaia-week-block/);
  assert.match(planner, /planeaia-week-block-label/);
  assert.match(planner, /isExpanded \? " is-expanded"/);
  assert.match(planner, /block\.schedules\.length === 1/);
  assert.match(planner, /isSingle \? " is-single"/);
  assert.match(planner, /Bloque/);
  assert.match(planner, /planeaia-week-block-courses/);
  assert.match(planner, /const blockInstanceKey = `\$\{period\.id\}-\$\{day\}-\$\{block\.key\}`/);
  assert.match(planner, /setExpandedBlockKey\(isExpanded \? null : blockInstanceKey\)/);
  assert.doesNotMatch(planner, /\{block\.schedules\.length\} cursos/);
  assert.match(styles, /planeaia-week-block-label/);
  assert.match(styles, /rotate\(-90deg\)/);
  assert.match(
    styles,
    /planeaia-week-block-courses \{[^}]*overscroll-behavior: contain/,
  );
  assert.match(styles, /planeaia-week-block\.is-expanded/);
  assert.match(styles, /width: min\(30rem/);
  assert.match(styles, /planeaia-week-block\.is-single/);
  assert.match(planner, /sweetalert2/);
  assert.doesNotMatch(planner, /window\.confirm/);
  assert.match(planner, /planeaia-teacher-listbox/);
  assert.match(planner, /role="listbox"/);
  assert.match(planner, /role="searchbox"/);
  assert.match(planner, /role="combobox"/);
  assert.match(planner, /planeaia-course-listbox/);
  assert.match(planner, /Escriba el nombre o código del curso/);
  assert.doesNotMatch(planner, /planeaia-teacher-count/);
  assert.match(planner, /Buscar docente/);
  assert.match(planner, /identification/);
  assert.match(planner, /Desasignar docente/);
  assert.match(planner, /Eliminar planificación/);
  assert.match(planner, /deleteSchedule/);
  assert.match(page, /DRAFT.*PUBLISHED/);
  assert.match(page, /status: \{ in: \["DRAFT", "PUBLISHED"\] \}/);
  assert.match(calendar, /Sesiones programadas/);
  assert.match(calendar, /calendarReferenceKey/);
  assert.match(calendar, /planeaia-event-summary/);
  assert.match(calendar, /courseCode/);
  assert.match(calendar, /courseCredits/);
  assert.match(calendar, /onDoubleClick/);
  assert.doesNotMatch(calendar, /onKeyDown=\{\(event\) => \{[\s\S]*openClassPlan/);
  assert.match(calendar, /planeaia-class-plan-dialog/);
  assert.match(calendar, /classPlanDialogOpen && selectedEvent \?/);
  assert.match(calendar, /planeaia-class-plan-agenda/);
  assert.match(calendar, /syllabia-table-grid/);
  assert.match(calendar, /selectedAgendaIds/);
  assert.match(calendar, /planeaia-ai-notebook/);
  assert.match(calendar, /planeaia-ai-response-space/);
  assert.match(calendar, /Respuesta del agente/);
  assert.match(calendar, /planeaia-ai-selection-context/);
  assert.match(calendar, /Sesiones enviadas al chat de IA/);
  assert.match(calendar, /planeaia-ai-composer-send/);
  assert.match(calendar, /ArrowUpIcon/);
  assert.match(calendar, /Enviar instrucción al agente/);
  assert.doesNotMatch(calendar, /Preparar sesión con IA/);
  assert.match(calendar, /PlaneaIAStreamingText/);
  assert.match(calendar, /planeaia-streaming-caret/);
  assert.match(calendar, /generateSessionProposal/);
  assert.doesNotMatch(calendar, /agentModality|agentLocation|agentDuration|agentResources/);
  assert.doesNotMatch(calendar, /<th>Sesión<\/th>/);
  assert.match(styles, /planeaia-event-summary/);
  assert.match(styles, /planeaia-class-plan-layout/);
  assert.match(styles, /planeaia-ai-notebook/);
  assert.match(styles, /dialog::backdrop/);
  assert.match(page, /selectedProgram && activePeriod/);
  assert.match(page, /PlaneaIASessionTabs/);
  assert.doesNotMatch(page, /<PlaneaIACalendar/);
  assert.match(sessionTabs, /role="tablist"/);
  assert.match(sessionTabs, /Agenda SyllabIA/);
  assert.match(sessionTabs, /Preparar sesión/);
  assert.match(sessionTabs, /Planeador semanal/);
  assert.match(sessionTabs, /Continuar preparación/);
  assert.match(sessionTabs, /Dictada/);
  assert.match(sessionTabs, /Pendiente/);
  assert.match(sessionTabs, /selectedWeek/);
  assert.match(planner, /malla publicada/);
  assert.match(service, /status: "CURRENT"/);
  assert.match(service, /disponible o entra en conflicto/);
  assert.match(service, /programId: input\.programId/);
  assert.match(service, /courseId: input\.courseId/);
  assert.match(planner, /availableSpaceIds/);
  assert.match(planner, /courseId\", courseId/);
  assert.match(schema, /model PlaneaIASpace/);
  assert.match(schema, /spaceId/);
});
