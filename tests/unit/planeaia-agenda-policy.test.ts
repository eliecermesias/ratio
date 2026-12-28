import assert from "node:assert/strict";
import test from "node:test";
import { selectPublishedAgendaItems } from "../../src/lib/planeaia/agenda-policy.ts";

const item = (id: string, complete = true) => ({ id, position: Number(id.replace("agenda-", "")), sessionLabel: "Semana 1", week: 1, topic: complete ? "Tema publicado" : "", learningOutcomes: [], activities: [], resources: [], teacherStrategy: [], studentStrategy: [], teacherHours: null, independentHours: null, objectiveCodes: [], relationKeys: [], complete });

test("selecciona temas publicados y conserva su orden de agenda", () => {
  assert.deepEqual(selectPublishedAgendaItems([item("agenda-1"), item("agenda-2")], ["agenda-2", "agenda-1"]).map((selected) => selected.id), ["agenda-2", "agenda-1"]);
});

test("rechaza temas externos o incompletos", () => {
  assert.throws(() => selectPublishedAgendaItems([item("agenda-1")], ["externo"]), /agenda publicada/);
  assert.throws(() => selectPublishedAgendaItems([item("agenda-1", false)], ["agenda-1"]), /incompleto/);
});
