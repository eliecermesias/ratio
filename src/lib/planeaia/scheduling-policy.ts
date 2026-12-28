export type WeeklyAvailabilityRule = {
  dayOfWeek: number;
  startMinute: number;
  endMinute: number;
  startsOn: string;
  endsOn: string;
  timeZone: string;
};

export type AvailabilityException = {
  exceptionDate: string;
  kind: "HOLIDAY" | "ABSENCE" | "BLOCK";
};

export type AvailabilityOccurrence = {
  occurrenceDate: string;
  dayOfWeek: number;
  startMinute: number;
  endMinute: number;
};

export type ScheduleConflict = {
  kind: "TEACHER" | "GROUP" | "LOCATION" | "RESOURCE";
  scheduleId: number;
};

export type ExistingSchedule = {
  id: number;
  teacherId: number | null;
  programId?: number;
  courseId?: number;
  spaceId?: number | null;
  groupCode?: string | null;
  dayOfWeek: number;
  startMinute: number;
  endMinute: number;
  locationLabel?: string | null;
  resourceLabel?: string | null;
};

export function assertValidAvailabilityRule(rule: WeeklyAvailabilityRule) {
  if (
    !Number.isInteger(rule.dayOfWeek) ||
    rule.dayOfWeek < 1 ||
    rule.dayOfWeek > 7
  )
    throw new Error("El día de la semana debe estar entre 1 y 7.");
  if (
    !Number.isInteger(rule.startMinute) ||
    !Number.isInteger(rule.endMinute) ||
    rule.startMinute < 0 ||
    rule.endMinute > 24 * 60 ||
    rule.startMinute >= rule.endMinute
  )
    throw new Error("La franja horaria no es válida.");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(rule.startsOn) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(rule.endsOn) ||
    rule.startsOn > rule.endsOn
  )
    throw new Error("El intervalo de disponibilidad no es válido.");
  if (!rule.timeZone.trim())
    throw new Error("La zona horaria institucional es obligatoria.");
  return true;
}

function dateAtUtc(date: string) {
  return new Date(`${date}T00:00:00.000Z`);
}

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function isoDayOfWeek(date: Date) {
  const day = date.getUTCDay();
  return day === 0 ? 7 : day;
}

export function previewWeeklyAvailability(
  rule: WeeklyAvailabilityRule,
  exceptions: AvailabilityException[] = [],
): AvailabilityOccurrence[] {
  assertValidAvailabilityRule(rule);
  const excluded = new Set(
    exceptions
      .filter((exception) => exception.kind !== "BLOCK")
      .map((exception) => exception.exceptionDate),
  );
  const occurrences: AvailabilityOccurrence[] = [];
  for (
    const cursor = dateAtUtc(rule.startsOn), end = dateAtUtc(rule.endsOn);
    cursor <= end;
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  ) {
    const occurrenceDate = isoDate(cursor);
    if (
      isoDayOfWeek(cursor) === rule.dayOfWeek &&
      !excluded.has(occurrenceDate)
    )
      occurrences.push({
        occurrenceDate,
        dayOfWeek: rule.dayOfWeek,
        startMinute: rule.startMinute,
        endMinute: rule.endMinute,
      });
  }
  return occurrences;
}

export function isSlotWithinAvailability(
  slot: {
    occurrenceDate: string;
    dayOfWeek: number;
    startMinute: number;
    endMinute: number;
  },
  rules: WeeklyAvailabilityRule[],
  exceptions: AvailabilityException[] = [],
) {
  return rules.some((rule) =>
    previewWeeklyAvailability(rule, exceptions).some(
      (candidate) =>
        candidate.occurrenceDate === slot.occurrenceDate &&
        candidate.dayOfWeek === slot.dayOfWeek &&
        candidate.startMinute <= slot.startMinute &&
        candidate.endMinute >= slot.endMinute,
    ),
  );
}

function overlaps(
  startMinute: number,
  endMinute: number,
  otherStart: number,
  otherEnd: number,
) {
  return startMinute < otherEnd && endMinute > otherStart;
}

function isSharedCrossProgramCourse(
  input: { programId?: number; courseId?: number; teacherId: number },
  schedule: ExistingSchedule,
) {
  return Boolean(
    input.programId !== undefined &&
    input.courseId !== undefined &&
    schedule.programId !== undefined &&
    schedule.courseId !== undefined &&
    schedule.programId !== input.programId &&
    schedule.courseId === input.courseId &&
    schedule.teacherId === input.teacherId,
  );
}

export function findCompatibleScheduleSlots(input: {
  teacherId: number;
  programId?: number;
  courseId?: number;
  spaceId?: number | null;
  groupCode?: string | null;
  startDate: string;
  endDate: string;
  durationMinutes: number;
  locationLabel?: string | null;
  resourceLabel?: string | null;
  rules: WeeklyAvailabilityRule[];
  exceptions?: AvailabilityException[];
  existingSchedules?: ExistingSchedule[];
}) {
  if (!Number.isInteger(input.durationMinutes) || input.durationMinutes <= 0)
    throw new Error("La duración de la sesión debe ser positiva.");
  const exceptions = input.exceptions ?? [];
  const existingSchedules = input.existingSchedules ?? [];
  const slots: Array<{
    occurrenceDate: string;
    dayOfWeek: number;
    startMinute: number;
    endMinute: number;
    conflicts: ScheduleConflict[];
  }> = [];
  for (const rule of input.rules) {
    const boundedRule = {
      ...rule,
      startsOn:
        rule.startsOn < input.startDate ? input.startDate : rule.startsOn,
      endsOn: rule.endsOn > input.endDate ? input.endDate : rule.endsOn,
    };
    for (const occurrence of previewWeeklyAvailability(
      boundedRule,
      exceptions,
    )) {
      for (
        let startMinute = occurrence.startMinute;
        startMinute + input.durationMinutes <= occurrence.endMinute;
        startMinute += 30
      ) {
        const endMinute = startMinute + input.durationMinutes;
        const conflicts = existingSchedules.flatMap((schedule) => {
          if (
            schedule.dayOfWeek !== occurrence.dayOfWeek ||
            !overlaps(
              startMinute,
              endMinute,
              schedule.startMinute,
              schedule.endMinute,
            )
          )
            return [];
          if (isSharedCrossProgramCourse(input, schedule)) return [];
          const kinds: ScheduleConflict["kind"][] = [];
          if (schedule.teacherId === input.teacherId) kinds.push("TEACHER");
          if (input.groupCode && schedule.groupCode === input.groupCode)
            kinds.push("GROUP");
          if (input.spaceId && schedule.spaceId === input.spaceId)
            kinds.push("LOCATION");
          if (
            input.locationLabel &&
            schedule.locationLabel === input.locationLabel
          )
            kinds.push("LOCATION");
          if (
            input.resourceLabel &&
            schedule.resourceLabel === input.resourceLabel
          )
            kinds.push("RESOURCE");
          return kinds.map((kind) => ({ kind, scheduleId: schedule.id }));
        });
        if (!conflicts.length)
          slots.push({
            occurrenceDate: occurrence.occurrenceDate,
            dayOfWeek: occurrence.dayOfWeek,
            startMinute,
            endMinute,
            conflicts: [],
          });
      }
    }
  }
  return slots;
}

export function previewWeeklySchedule(
  input: {
    dayOfWeek: number;
    startMinute: number;
    endMinute: number;
    startsOn: string;
    endsOn: string;
    timeZone: string;
  },
  exceptions: AvailabilityException[] = [],
) {
  return previewWeeklyAvailability(input, exceptions);
}

export function assertOutsideAvailabilityException(
  reason: string,
  evidence: string,
) {
  if (!reason.trim() || !evidence.trim())
    throw new Error(
      "Una excepción fuera de disponibilidad requiere motivo y evidencia.",
    );
  return true;
}
