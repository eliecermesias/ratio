import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../../src/app/planeaia/", import.meta.url);

test("la disponibilidad docente se gestiona en TableGrid con modal centrada", async () => {
  const [table, page, styles, actions] = await Promise.all([
    readFile(new URL("availability-table.tsx", root), "utf8"),
    readFile(new URL("page.tsx", root), "utf8"),
    readFile(new URL("../globals.css", root), "utf8"),
    readFile(new URL("actions.ts", root), "utf8"),
  ]);

  assert.match(table, /<table className="planeaia-availability-table">/);
  assert.match(table, /data-table-ratio="planeaia-availability"/);
  assert.match(table, /availabilityGroups/);
  assert.match(
    table,
    /<th>Docente<\/th>\s*<th>Período<\/th>\s*<th>Dedicación<\/th>\s*<th>Estado<\/th>\s*<th>Acciones<\/th>/,
  );
  assert.match(table, /Disponibilidad extendida/);
  assert.match(table, /CalendarDaysIcon/);
  assert.match(table, /planeaia-availability-detail-dialog/);
  assert.match(table, /Docente/);
  assert.match(table, /Día/);
  assert.match(table, /Horario/);
  assert.match(table, /<dialog/);
  assert.match(table, /planeaia-teacher-autocomplete/);
  assert.match(table, /daySchedules/);
  assert.match(table, /Personalizar fechas de vigencia/);
  assert.match(table, /dd\/mm\/yyyy/);
  assert.match(table, /Mañana/);
  assert.match(table, /Tarde/);
  assert.match(table, /Noche/);
  assert.match(table, /dedicationType/);
  assert.match(table, /TC/);
  assert.match(table, /MT/);
  assert.match(table, /HC/);
  assert.match(table, /TC - Tiempo Completo/);
  assert.match(table, /MT - Medio Tiempo/);
  assert.match(table, /HC - Hora Cátedra/);
  assert.match(table, /applyDedicationType/);
  assert.match(table, /type === "HC"\s*\n?\s*\? false/);
  assert.match(table, /day\.dayOfWeek <= 5/);
  assert.match(table, /day\.dayOfWeek === 6 && slot\.key === "morning"/);
  assert.match(table, /day\.dayOfWeek === 7 && slot\.key === "night"/);
  assert.doesNotMatch(table, /Medio tiempo:.*20 de 20 horas semanales/);
  assert.doesNotMatch(table, /Autocomplete limitado a docentes de tu alcance/);
  assert.match(table, /min=\{window\.startTime\}/);
  assert.match(table, /aria-label=\{`Activar/);
  assert.match(table, /Editar disponibilidad/);
  assert.match(table, /Retirar disponibilidad/);
  assert.match(table, /Eliminar permanentemente/);
  assert.match(styles, /planeaia-availability-dialog \{[^}]*margin: auto/);
  assert.match(styles, /planeaia-day-schedule-scroll \{[^}]*overflow-y: auto/);
  assert.match(styles, /planeaia-availability-dialog \{[^}]*overflow: hidden/);
  assert.match(
    styles,
    /planeaia-availability-table-wrap \{[^}]*overflow-y: auto/,
  );
  assert.match(
    styles,
    /planeaia-availability-detail-dialog \{[^}]*overflow: hidden/,
  );
  assert.match(
    styles,
    /planeaia-availability-detail-list \{[^}]*overflow-y: auto/,
  );
  assert.match(
    styles,
    /planeaia-availability-dialog form \{[^}]*display: flex/,
  );
  assert.match(styles, /width: min\(76rem/);
  assert.match(styles, /planeaia-day-schedule-cell \{[^}]*align-items: center/);
  assert.match(
    styles,
    /planeaia-dedication-option input \{[^}]*clip-path: inset\(50%\)/,
  );
  assert.match(styles, /planeaia-dedication-option:has\(input:focus-visible\)/);
  assert.match(
    styles,
    /grid-template-columns: minmax\(5\.5rem, 0\.4fr\) repeat\(3, minmax\(12rem, 1fr\)\)/,
  );
  assert.match(styles, /planeaia-day-check \{[\s\S]*align-self: center/);
  assert.match(actions, /shiftWindows/);
  assert.match(actions, /no pertenece a la jornada indicada/);
  assert.match(actions, /20 horas semanales/);
  assert.match(page, /PlaneaIAAvailabilityTable/);
  assert.match(page, /showAvailabilityEditor=\{false\}/);
  assert.match(page, /academicPeriodId: \{ in: periods\.map/);
});

test("la autorización limita la edición transversal al alcance institucional", async () => {
  const authorization = await readFile(
    new URL(
      "../../src/lib/planeaia/availability-authorization.ts",
      import.meta.url,
    ),
    "utf8",
  );
  const service = await readFile(
    new URL("../../src/lib/planeaia/availability-service.ts", import.meta.url),
    "utf8",
  );

  assert.match(authorization, /isPlatformOperator/);
  assert.match(authorization, /DIRECTOR_PROGRAMA/);
  assert.match(authorization, /DECANO/);
  assert.match(authorization, /scopeType === "PROGRAM"/);
  assert.match(authorization, /scopeType === "FACULTY"/);
  assert.match(service, /updatePlaneaIATeacherAvailability/);
  assert.match(service, /deletePlaneaIATeacherAvailability/);
  assert.match(service, /authorizePlaneaIAAvailabilityManagement/);
});
