import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("CurricIA expone canvas, controles accesibles y modal contextual", async () => {
  const board = await readFile(
    new URL("../../src/app/curricia/malla-board.tsx", import.meta.url),
    "utf8",
  );
  const editor = await readFile(
    new URL("../../src/app/curricia/course-editor-modal.tsx", import.meta.url),
    "utf8",
  );
  const academicConfig = await readFile(
    new URL(
      "../../src/app/curricia/academic-reference-config-modal.tsx",
      import.meta.url,
    ),
    "utf8",
  );
  const academicActions = await readFile(
    new URL(
      "../../src/app/curricia/academic-reference-actions.ts",
      import.meta.url,
    ),
    "utf8",
  );
  const flow = await readFile(
    new URL("../../src/app/curricia/malla-flow.tsx", import.meta.url),
    "utf8",
  );
  const styles = await readFile(
    new URL("../../src/app/globals.css", import.meta.url),
    "utf8",
  );
  assert.match(board, /role="dialog"/);
  assert.match(board, /aria-live="polite"/);
  assert.match(board, /map\.status === "DRAFT"/);
  assert.match(board, /Crear versión para editar/);
  assert.match(board, /Malla publicada/);
  assert.match(editor, /autoFocus/);
  assert.match(board, /Gestionar prerrequisitos/);
  assert.doesNotMatch(board, /Configurar RA, competencias y objetivos/);
  assert.doesNotMatch(board, /AcademicReferenceConfigModal/);
  assert.match(academicConfig, /Objetivo del programa/);
  assert.match(academicConfig, /Resultado de aprendizaje/);
  assert.match(academicConfig, /role="dialog"/);
  assert.match(academicActions, /createCurricularReference/);
  assert.match(academicActions, /requireCurriciaUser/);
  assert.match(board, /type="checkbox"/);
  assert.match(flow, /@xyflow\/react/);
  assert.match(flow, /MiniMap/);
  assert.match(flow, /onNodeDragStop/);
  assert.match(styles, /curricia-flow-placeholder/);
  assert.match(styles, /prefers-reduced-motion/);
});

test("CurricIA ofrece una alternativa de teclado para mover cursos", async () => {
  const panel = await readFile(
    new URL("../../src/app/curricia/course-move-panel.tsx", import.meta.url),
    "utf8",
  );
  assert.match(panel, /Gestión de cursos/);
  assert.match(panel, /form\.set\("termNumber"/);
  assert.match(panel, /updateCurricularCourse/);
  assert.match(panel, /onBlur/);
  assert.doesNotMatch(panel, /Guardar posición/);
});

test("CurricIA usa la IES activa y reserva el selector para operadores no superadmin", async () => {
  const page = await readFile(
    new URL("../../src/app/curricia/page.tsx", import.meta.url),
    "utf8",
  );
  const selector = await readFile(
    new URL("../../src/app/curricia/context-selector.tsx", import.meta.url),
    "utf8",
  );
  const route = await readFile(
    new URL(
      "../../src/app/api/catalog/institutions/search/route.ts",
      import.meta.url,
    ),
    "utf8",
  );
  assert.match(page, /isSuperadmin/);
  assert.match(
    page,
    /const canChooseInstitution = platformOperator && !superadmin/,
  );
  assert.match(page, /superadmin\s*\?\s*activeContext\?\.activeInstitutionId/);
  assert.match(page, /institutions=\{\s*canChooseInstitution\s*\?/);
  assert.match(selector, /api\/catalog\/institutions\/search/);
  assert.match(selector, /query\.length < 2/);
  assert.match(route, /take: 20/);
});
