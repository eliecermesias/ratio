import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("CurricIA expone canvas, controles accesibles y modal contextual", async () => {
  const board = await readFile(new URL("../../src/app/curricia/malla-board.tsx", import.meta.url), "utf8");
  const editor = await readFile(new URL("../../src/app/curricia/course-editor-modal.tsx", import.meta.url), "utf8");
  const flow = await readFile(new URL("../../src/app/curricia/malla-flow.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../../src/app/globals.css", import.meta.url), "utf8");
  assert.match(board, /role="dialog"/);
  assert.match(board, /aria-live="polite"/);
  assert.match(editor, /autoFocus/);
  assert.match(board, /Gestionar prerrequisitos/);
  assert.match(board, /type="checkbox"/);
  assert.match(flow, /@xyflow\/react/);
  assert.match(flow, /MiniMap/);
  assert.match(flow, /onNodeDragStop/);
  assert.match(styles, /curricia-flow-placeholder/);
  assert.match(styles, /prefers-reduced-motion/);
});

test("CurricIA ofrece una alternativa de teclado para mover cursos", async () => {
  const panel = await readFile(new URL("../../src/app/curricia/course-move-panel.tsx", import.meta.url), "utf8");
  assert.match(panel, /Gestión de cursos/);
  assert.match(panel, /form\.set\("termNumber"/);
  assert.match(panel, /updateCurricularCourse/);
  assert.match(panel, /onBlur/);
  assert.doesNotMatch(panel, /Guardar posición/);
});
