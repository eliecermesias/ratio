import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("SyllabIA conserva composición CurricIA y sus tokens de marca", async () => {
  const page = await readFile(
    new URL("../../src/app/syllabia/page.tsx", import.meta.url),
    "utf8",
  );
  const styles = await readFile(
    new URL("../../src/app/globals.css", import.meta.url),
    "utf8",
  );
  assert.match(page, /curricia-page syllabia-page/);
  assert.match(page, /curricia-context-panel/);
  assert.match(page, /CurriciaProgramSelector/);
  assert.match(page, /status: "CURRENT"/);
  assert.match(page, /Los borradores no son fuente oficial/);
  assert.match(page, /!selectedProgram \? null/);
  assert.match(page, /SyllabiaBoard/);
  const board = await readFile(
    new URL("../../src/app/syllabia/syllabia-board.tsx", import.meta.url),
    "utf8",
  );
  assert.match(styles, /--workspace-accent: #13ae69/);
  assert.match(styles, /--workspace-accent-deep: #087b49/);
  assert.match(styles, /--workspace-soft: #e8f8f0/);
  assert.match(
    styles,
    /curricia-context-panel:has\(.curricia-context-form-with-institution\)/,
  );
  assert.match(
    styles,
    /\.curricia-context-form-with-institution[\s\S]*?min-width: 0;/,
  );
  assert.match(styles, /prefers-reduced-motion/);
  assert.match(board, /Configuración académica/);
  assert.match(board, /AcademicReferenceConfigModal/);
});

test("SyllabIA usa la IES activa y oculta el autocomplete al superadmin", async () => {
  const page = await readFile(
    new URL("../../src/app/syllabia/page.tsx", import.meta.url),
    "utf8",
  );
  assert.match(page, /isSuperadmin/);
  assert.match(
    page,
    /const canChooseInstitution = platformOperator && !superadmin/,
  );
  assert.match(page, /superadmin\s*\?\s*activeContext\?\.activeInstitutionId/);
  assert.match(page, /institutions=\{\s*canChooseInstitution\s*\?/);
});

test("SyllabIA editor contempla contenido propio, dominio y perfiles enriquecidos", async () => {
  const editor = await readFile(
    new URL("../../src/app/syllabia/syllabia-editor.tsx", import.meta.url),
    "utf8",
  );
  const board = await readFile(
    new URL("../../src/app/syllabia/syllabia-board.tsx", import.meta.url),
    "utf8",
  );
  const domain = await readFile(
    new URL("../../src/lib/syllabia/definitions.ts", import.meta.url),
    "utf8",
  );
  assert.match(editor, /Perfil de ingreso/);
  assert.match(editor, /Perfil de salida/);
  assert.match(editor, /Criterios de dominio para EvalIA/);
  assert.match(editor, /AgendaGrid/);
  assert.match(editor, /Agregar semana/);
  assert.match(editor, /TopicsGrid/);
  assert.match(editor, /Unidades, temas y subtemas/);
  assert.match(editor, /Agregar unidad/);
  assert.match(editor, /Agregar subtema/);
  assert.match(editor, /Unidad \{unitIndex \+ 1\}/);
  assert.match(editor, /Eliminar subtema/);
  assert.match(editor, /syllabia-topics-grid/);
  assert.match(editor, /Paginación de unidades/);
  assert.match(editor, /Registros por página/);
  assert.match(editor, /Página siguiente/);
  assert.match(editor, /ChevronLeftIcon/);
  assert.match(editor, /ChevronRightIcon/);
  assert.match(editor, /values.length}.*unidades/);
  assert.match(
    await readFile(
      new URL("../../src/app/globals.css", import.meta.url),
      "utf8",
    ),
    /\.syllabia-topics-modal[^}]*height: calc\(100vh - 24px\)/,
  );
  assert.match(
    await readFile(
      new URL("../../src/app/globals.css", import.meta.url),
      "utf8",
    ),
    /\.syllabia-topics-grid \.syllabia-table-scroll[^}]*overflow-y: auto/,
  );
  assert.match(editor, /Perfil de ingreso/);
  assert.match(editor, /Perfil de salida/);
  assert.match(editor, /aria-live="polite"/);
  assert.match(editor, /const readOnly = !editable/);
  assert.doesNotMatch(board, /onDoubleClick/);
  assert.match(board, /Agregar elementos/);
  assert.match(board, /Ver documento/);
  assert.match(board, /SyllabiaDocumentView/);
  assert.match(board, /completion\.missing/);
  assert.match(board, /completionFor/);
  assert.match(board, /is-completion-partial/);
  assert.match(board, /Completitud del syllabus/);
  assert.match(board, /Contenido/);
  assert.match(board, /Descripción/);
  assert.match(board, /Justificación/);
  assert.match(board, /Objetivos educacionales/);
  assert.match(board, /Competencias y Resultados de Aprendizaje/);
  assert.match(board, /Objetivos del curso/);
  assert.match(board, /Temas y subtemas/);
  assert.match(board, /Agenda/);
  assert.doesNotMatch(board, /\["Actividades didácticas"/);
  assert.match(board, /Metodologías/);
  assert.doesNotMatch(board, /id: "activities"/);
  assert.doesNotMatch(board, /ActivityTypeConfigModal/);
  assert.match(board, /Evaluación/);
  assert.match(board, /Perfil de ingreso/);
  assert.match(board, /Perfil de salida/);
  assert.match(board, /Recursos y software/);
  assert.match(board, /Bibliografía/);
  assert.match(board, /Políticas del curso/);
  assert.match(board, /role="dialog"/);
  assert.match(board, /Selecciona el elemento/);
  assert.match(board, /Al seleccionar una opción se abrirá su formulario/);
  assert.match(board, /setSelectorOpen\(false\)/);
  assert.match(board, /modalAction/);
  assert.doesNotMatch(board, /getSyllabiaCourseTemplate/);
  assert.match(editor, /ActivityCatalogGrid/);
  assert.match(editor, /AgendaGrid/);
  assert.match(editor, /teacherStrategy/);
  assert.match(editor, /AgendaMultiSelect/);
  assert.match(editor, /configuredWeeks/);
  assert.match(editor, /completeAgenda/);
  assert.match(editor, /objectiveRelations/);
  assert.doesNotMatch(editor, /<AgendaGrid[^>]+onAutosave/);
  assert.match(editor, /syllabia-agenda-grid/);
  assert.match(
    await readFile(
      new URL("../../src/app/globals.css", import.meta.url),
      "utf8",
    ),
    /\.syllabia-agenda-grid \.agenda-col-strategy/,
  );
  assert.match(editor, /Editar texto/);
  assert.match(editor, /updateProgramAcademicReference/);
  assert.match(editor, /pendingRelations/);
  assert.match(editor, /curricularRelations/);
  assert.doesNotMatch(editor, /Editor Quill · Texto enriquecido/);
  assert.match(
    await readFile(
      new URL("../../src/app/globals.css", import.meta.url),
      "utf8",
    ),
    /\.syllabia-quill-shell \{[^}]*height: 260px;[^}]*max-height: 260px/,
  );
  assert.match(
    await readFile(
      new URL("../../src/app/globals.css", import.meta.url),
      "utf8",
    ),
    /\.syllabia-quill-shell \.ql-editor[\s\S]*height: 100%[\s\S]*overflow-y: auto/,
  );
  assert.match(editor, /const submitLabel/);
  assert.match(editor, />Guardar<\/button>/);
  assert.match(editor, /Objetivo general/);
  assert.match(editor, /Objetivo específico/);
  assert.match(editor, /SpecificObjectivesGrid/);
  assert.match(editor, /SpecificObjectivesRelationGrid/);
  assert.match(editor, /syllabia-objective-relation-chip/);
  assert.match(editor, /relationKeys/);
  assert.match(editor, /Ver texto completo/);
  assert.match(editor, /syllabia-grid-cell-value-multiline/);
  assert.match(domain, /no puede modificar el código/);
  assert.match(editor, /Actividades didácticas/);
  assert.match(editor, /const percentageValue/);
  assert.match(editor, /const totalFor/);
  assert.match(editor, /Total de cortes/);
  assert.match(editor, /Corte %/);
  assert.match(editor, /"Porcentaje"/);
  assert.match(editor, /"Actividad"/);
  assert.match(editor, /"Fecha o semana"/);
  assert.match(editor, /methodologies/);
  assert.match(
    editor,
    /RichTextField label="Criterios de dominio para EvalIA"/,
  );
  assert.match(editor, /RichTextField label={textLabel}/);
  assert.match(editor, /resources/);
  assert.match(editor, /function BibliographyGrid/);
  assert.match(
    await readFile(
      new URL("../../src/app/syllabia/page.tsx", import.meta.url),
      "utf8",
    ),
    /termDurationWeeks: term.durationWeeks/,
  );
  const documentView = await readFile(
    new URL(
      "../../src/app/syllabia/syllabia-document-view.tsx",
      import.meta.url,
    ),
    "utf8",
  );
  const pdfRoute = await readFile(
    new URL(
      "../../src/app/api/syllabia/definitions/[id]/pdf/route.ts",
      import.meta.url,
    ),
    "utf8",
  );
  assert.match(documentView, /<EvaluationTable/);
  assert.match(documentView, /CompetencyRelationsTable/);
  assert.match(documentView, /<th>Código<\/th>/);
  assert.match(documentView, /<AgendaTable/);
  assert.match(pdfRoute, /renderTable\("Criterios de evaluación"/);
  assert.match(pdfRoute, /renderTable\("Objetivos específicos"/);
  assert.match(pdfRoute, /renderTable\("Agenda de trabajo"/);
  assert.match(
    pdfRoute,
    /renderTable\("Competencias y resultados de aprendizaje"/,
  );
  assert.match(editor, /syllabia-bibliography-grid/);
  assert.match(editor, /ChevronUpDownIcon/);
  assert.match(editor, /data-tooltip="Agregar referencia"/);
  assert.match(editor, /data-tooltip="Eliminar referencia"/);
  assert.match(board, /syllabia-methodologies-modal/);
  assert.doesNotMatch(editor, /\{type\.label\} · v\{type\.version\}/);
  assert.doesNotMatch(board, /Competencias, CA, RA y relación I\/R\/A/);
  assert.match(board, /term-tone-/);
  assert.match(board, /SyllabIA agrega/);
});

test("SyllabIA presenta la configuración curricular por programa y oculta PEO vacíos", async () => {
  const modal = await readFile(
    new URL(
      "../../src/app/curricia/academic-reference-config-modal.tsx",
      import.meta.url,
    ),
    "utf8",
  );
  const editor = await readFile(
    new URL("../../src/app/syllabia/syllabia-editor.tsx", import.meta.url),
    "utf8",
  );
  const pendingRelations = await readFile(
    new URL(
      "../../src/app/syllabia/pending-relations-grid.tsx",
      import.meta.url,
    ),
    "utf8",
  );
  const strategyGrid = await readFile(
    new URL(
      "../../src/app/syllabia/activity-type-config-modal.tsx",
      import.meta.url,
    ),
    "utf8",
  );
  const board = await readFile(
    new URL("../../src/app/syllabia/syllabia-board.tsx", import.meta.url),
    "utf8",
  );
  const documentView = await readFile(
    new URL(
      "../../src/app/syllabia/syllabia-document-view.tsx",
      import.meta.url,
    ),
    "utf8",
  );
  assert.match(modal, /PEO/);
  assert.match(modal, /Competencias \/ CA/);
  assert.match(modal, /Resultados de aprendizaje/);
  assert.match(modal, /Activar|Desactivar/);
  assert.match(modal, /Fuente bloqueada/);
  assert.match(documentView, /PEO Id/);
  assert.match(documentView, /peos\.length > 0/);
  assert.match(documentView, /PEO Alcance/);
  assert.match(documentView, /syllabia-document-subtopics/);
  assert.match(documentView, /typeof definition\.masteryCriteria === "string"/);
  assert.match(documentView, /syllabia-pdf-viewer-shell/);
  assert.match(documentView, /Visor PDF/);
  assert.match(documentView, /Unidad \/ tema/);
  assert.match(modal, /titleEnglish/);
  assert.match(modal, /Descripción \(Español\)/);
  assert.match(modal, /Description \(English\)/);
  assert.match(modal, /SYLLABIA_ELEMENTS/);
  assert.match(modal, /ActivityTypeConfigGrid/);
  assert.match(
    modal,
    /SYLLABIA_ELEMENTS: "Estrategias de enseñanza y aprendizaje"/,
  );
  assert.match(strategyGrid, /Buscar categoría, estrategia o competencia/);
  assert.match(strategyGrid, /Mecánica y aplicación/);
  assert.match(strategyGrid, /mainCompetence/);
  assert.match(strategyGrid, /syllabia-strategy-grid/);
  assert.match(editor, /agendaStrategyOptions = \(types/);
  assert.match(board, /activityTypes=\{localActivityTypes\}/);
  assert.match(strategyGrid, /Página siguiente/);
  assert.match(modal, /type="search"/);
  assert.match(modal, /Página siguiente/);
  assert.match(modal, /Registros/);
  assert.match(modal, /Descripción/);
  assert.match(modal, /curricia-reference-switch/);
  assert.match(modal, /onDoubleClick/);
  assert.match(modal, /Se guarda automáticamente al salir/);
  assert.match(editor, /syllabia-reference-disclosure/);
  assert.match(editor, /ProgramObjectiveGrid/);
  assert.match(editor, /PendingRelationsGrid/);
  assert.match(pendingRelations, /PEO aplicables al programa/);
  assert.match(pendingRelations, /Resultados de aprendizaje \(RA\)/);
  assert.match(pendingRelations, /RatioMultiSelect/);
  assert.match(pendingRelations, /I · Introduce/);
  assert.match(pendingRelations, />Aceptar</);
  assert.match(pendingRelations, />Cancelar</);
  assert.match(pendingRelations, /Swal\.fire/);
  assert.doesNotMatch(pendingRelations, /onAutosave/);
  assert.match(pendingRelations, /Página siguiente/);
});

test("SyllabIA conserva los recorridos críticos en servidor", async () => {
  const api = await readFile(
    new URL(
      "../../src/app/api/syllabia/definitions/[id]/route.ts",
      import.meta.url,
    ),
    "utf8",
  );
  const pdf = await readFile(
    new URL(
      "../../src/app/api/syllabia/definitions/[id]/pdf/route.ts",
      import.meta.url,
    ),
    "utf8",
  );
  const transition = await readFile(
    new URL(
      "../../src/app/api/syllabia/definitions/[id]/transition/route.ts",
      import.meta.url,
    ),
    "utf8",
  );
  const domain = await readFile(
    new URL("../../src/lib/syllabia/definitions.ts", import.meta.url),
    "utf8",
  );
  assert.match(api, /getSyllabiaDefinitionContract/);
  assert.match(api, /updateSyllabiaDefinitionForm/);
  assert.match(pdf, /application\/pdf/);
  assert.match(pdf, /addPdfContent/);
  assert.match(pdf, /normalizeSyllabiaElementOrder/);
  assert.doesNotMatch(pdf, /Actividades didácticas/);
  assert.match(transition, /transitionSyllabiaDefinition/);
  assert.match(domain, /sourceOutdated/);
  assert.match(domain, /no gestiona mallas/);
  assert.match(domain, /weightsByCut/);
});
