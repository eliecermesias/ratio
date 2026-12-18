import assert from "node:assert/strict";
import test from "node:test";
import {
  assertOutsideAvailabilityException,
  assertValidAvailabilityRule,
  findCompatibleScheduleSlots,
  isSlotWithinAvailability,
  previewWeeklyAvailability,
} from "../../src/lib/planeaia/scheduling-policy.ts";

const rule = {
  dayOfWeek: 1,
  startMinute: 8 * 60,
  endMinute: 10 * 60,
  startsOn: "2027-02-01",
  endsOn: "2027-02-22",
  timeZone: "America/Bogota",
};

test("valida y previsualiza una disponibilidad semanal", () => {
  assert.equal(assertValidAvailabilityRule(rule), true);
  assert.deepEqual(
    previewWeeklyAvailability(rule).map((item) => item.occurrenceDate),
    ["2027-02-01", "2027-02-08", "2027-02-15", "2027-02-22"],
  );
  assert.equal(
    isSlotWithinAvailability(
      {
        occurrenceDate: "2027-02-08",
        dayOfWeek: 1,
        startMinute: 8 * 60 + 15,
        endMinute: 9 * 60,
      },
      [rule],
    ),
    true,
  );
});

test("las excepciones excluyen solo la ocurrencia concreta", () => {
  const occurrences = previewWeeklyAvailability(rule, [
    { exceptionDate: "2027-02-08", kind: "ABSENCE" },
  ]);
  assert.deepEqual(
    occurrences.map((item) => item.occurrenceDate),
    ["2027-02-01", "2027-02-15", "2027-02-22"],
  );
  assert.equal(
    isSlotWithinAvailability(
      {
        occurrenceDate: "2027-02-08",
        dayOfWeek: 1,
        startMinute: 8 * 60,
        endMinute: 9 * 60,
      },
      [rule],
      [{ exceptionDate: "2027-02-08", kind: "ABSENCE" }],
    ),
    false,
  );
});

test("rechaza franjas, días e intervalos inválidos", () => {
  assert.throws(() => assertValidAvailabilityRule({ ...rule, dayOfWeek: 8 }));
  assert.throws(() =>
    assertValidAvailabilityRule({ ...rule, startMinute: 600, endMinute: 500 }),
  );
  assert.throws(() =>
    assertValidAvailabilityRule({
      ...rule,
      startsOn: "2027-03-01",
      endsOn: "2027-02-01",
    }),
  );
});

test("las franjas candidatas respetan duración y conflictos de docente, grupo y ambiente", () => {
  const slots = findCompatibleScheduleSlots({
    teacherId: 7,
    groupCode: "A",
    startDate: "2027-02-01",
    endDate: "2027-02-01",
    durationMinutes: 60,
    locationLabel: "Lab 1",
    rules: [rule],
    existingSchedules: [],
  });
  assert.deepEqual(
    slots.map((slot) => [slot.startMinute, slot.endMinute]),
    [
      [480, 540],
      [510, 570],
      [540, 600],
    ],
  );
  const blocked = findCompatibleScheduleSlots({
    teacherId: 7,
    groupCode: "A",
    startDate: "2027-02-01",
    endDate: "2027-02-01",
    durationMinutes: 60,
    locationLabel: "Lab 1",
    rules: [rule],
    existingSchedules: [
      {
        id: 10,
        teacherId: 7,
        groupCode: "A",
        dayOfWeek: 1,
        startMinute: 480,
        endMinute: 600,
        locationLabel: "Lab 1",
      },
    ],
  });
  assert.deepEqual(blocked, []);
});

test("permite compartir una oferta entre programas solo para el mismo curso y docente", () => {
  const shared = findCompatibleScheduleSlots({
    teacherId: 7,
    programId: 2,
    courseId: 40,
    spaceId: 12,
    groupCode: "B",
    startDate: "2027-02-01",
    endDate: "2027-02-01",
    durationMinutes: 60,
    locationLabel: "Lab 1",
    rules: [rule],
    existingSchedules: [
      {
        id: 11,
        teacherId: 7,
        programId: 1,
        courseId: 40,
        spaceId: 12,
        groupCode: "A",
        dayOfWeek: 1,
        startMinute: 480,
        endMinute: 600,
        locationLabel: "Lab 1",
      },
    ],
  });
  assert.equal(shared.length, 3);

  const differentCourse = findCompatibleScheduleSlots({
    teacherId: 7,
    programId: 2,
    courseId: 41,
    spaceId: 12,
    startDate: "2027-02-01",
    endDate: "2027-02-01",
    durationMinutes: 60,
    locationLabel: "Lab 1",
    rules: [rule],
    existingSchedules: [
      {
        id: 11,
        teacherId: 7,
        programId: 1,
        courseId: 40,
        spaceId: 12,
        dayOfWeek: 1,
        startMinute: 480,
        endMinute: 600,
        locationLabel: "Lab 1",
      },
    ],
  });
  assert.deepEqual(differentCourse, []);
});

test("una excepción fuera de disponibilidad exige trazabilidad", () => {
  assert.equal(
    assertOutsideAvailabilityException(
      "Actividad institucional",
      "Acta-2027-01",
    ),
    true,
  );
  assert.throws(() => assertOutsideAvailabilityException("", "Acta-2027-01"));
  assert.throws(() =>
    assertOutsideAvailabilityException("Actividad institucional", ""),
  );
});
