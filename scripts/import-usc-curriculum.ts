import "dotenv/config";

import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { basename, resolve } from "node:path";
import pg from "pg";

type CsvCourse = {
  faculty: string;
  level: string;
  program: string;
  semester: number;
  periodLabel: string;
  course: string;
  credits: number;
  row: number;
};

type Program = {
  id: number;
  official_name: string;
  local_name_override: string | null;
  modality: string;
  academic_level: string;
  education_level: string;
  faculty: string | null;
  locations: string[];
};

const sourcePath = resolve(process.argv.find((argument) => argument.startsWith("--source="))?.slice("--source=".length) ?? "Context/mallas/USC_Cursos.csv");
const sourceName = basename(sourcePath);
const institutionName = "UNIVERSIDAD SANTIAGO DE CALI";
const institutionIdArgument = process.argv.find((argument) => argument.startsWith("--institution-id="))?.slice("--institution-id=".length);
const applying = process.argv.includes("--apply");
const includeNoSnies = process.argv.includes("--include-no-snies");

function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(field.trim());
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      row.push(field.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field || row.length) {
    row.push(field.trim());
    if (row.some(Boolean)) rows.push(row);
  }
  if (quoted) throw new Error("El CSV tiene un campo entrecomillado sin cerrar.");
  return rows;
}

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}

function curricularCore(value: string) {
  let name = normalize(value)
    .replace(/\s+(CALI|PALMIRA)$/, "")
    .replace(/\s+PRESENCIAL Y VIRTUAL$/, "")
    .replace(/\s+VIRTUAL$/, "")
    .replace(/\s+PRESENCIAL Y VIRTUAL$/, "");
  const prefixes = [
    /^ESPECIALIZACION (?:EN|DE) /,
    /^MAESTRIA (?:EN|DE) /,
    /^DOCTORADO (?:EN|DE) /,
    /^INGENIERIA (?:EN|DE) /,
    /^INGENIERIA /,
    /^LICENCIATURA (?:EN|DE) /,
    /^TECNOLOGIA (?:EN|DE) /,
    /^TECNICO PROFESIONAL (?:EN|DE) /,
    /^TECNOLOGIA /,
  ];
  for (const prefix of prefixes) {
    if (prefix.test(name)) {
      name = name.replace(prefix, "");
      break;
    }
  }
  const aliases: Record<string, string> = {
    "DERECHO": "DERECHO",
    "CIENCIA POLITICA": "POLITICA",
    "ADMINISTRACION DE EMPRESAS": "ADMINISTRACION DE EMPRESAS",
    "ADMINISTRACION DE EMPRESAS PALMIRA": "ADMINISTRACION DE EMPRESAS",
    "CONTADURIA PUBLICA": "CONTADURIA PUBLICA",
    "ECONOMIA": "ECONOMIA",
    "ENFERMERIA": "ENFERMERIA",
    "FISIOTERAPIA": "FISIOTERAPIA",
    "FONOAUDIOLOGIA": "FONOAUDIOLOGIA",
    "MICROBIOLOGIA": "MICROBIOLOGIA",
    "MEDICINA VETERINARIA": "MEDICINA VETERINARIA",
    "MEDICINA": "MEDICINA",
    "ODONTOLOGIA": "ODONTOLOGIA",
    "PSICOLOGIA": "PSICOLOGIA",
    "QUIMICA": "QUIMICA",
    "QUIMICA FARMACEUTICA": "QUIMICA FARMACEUTICA",
    "TERAPIA RESPIRATORIA": "TERAPIA RESPIRATORIA",
    "TRABAJO SOCIAL": "TRABAJO SOCIAL",
    "COMUNICACION SOCIAL": "COMUNICACION SOCIAL",
    "PUBLICIDAD": "PUBLICIDAD",
    "FINANZAS Y NEGOCIOS INTERNACIONALES": "FINANZAS Y NEGOCIOS INTERNACIONALES",
    "MERCADEO": "MERCADEO",
    "INGENIERIA ELECTRONICA": "ELECTRONICA",
    "INGENIERIA DE SISTEMAS": "SISTEMAS",
    "INGENIERIA INDUSTRIAL": "INDUSTRIAL",
    "INGENIERIA ENERGIAS": "ENERGIAS",
    "EDUCACION FISICA Y DEPORTE": "EDUCACION FISICA Y DEPORTE",
    "EDUCACION INFANTIL": "EDUCACION INFANTIL",
    "LENGUAS EXTRANJERAS CON ENFASIS EN INGLES Y FRANCES": "LENGUAS EXTRANJERAS INGLES FRANCES",
    "LENGUAS EXTRANJERAS CON ENFASIS EN INGLES": "LENGUAS EXTRANJERAS INGLES",
    "REGENDIA DE FARMACIA": "REGENCIA DE FARMACIA",
    "REGENCIA DE FARMACIA": "REGENCIA DE FARMACIA",
    "BIOINGENIERIA": "BIOINGENIERIA",
    "APLICACION Y TECNOLOGIA DE DRONES": "DRONES",
    "BIOMEDICA": "BIOMEDICO",
  };
  return aliases[name] ?? name;
}

function officialCore(value: string) {
  let name = normalize(value).replace(/\s+A$/, "").replace(/\s*\.$/, "");
  const aliases: Record<string, string> = {
    "ARQUITECTO": "ARQUITECTURA",
    "ADMINISTRADOR DE NEGOCIOS": "ADMINISTRACION DE NEGOCIOS",
    "CONTADOR PUBLICO": "CONTADURIA PUBLICA",
    "DISENADOR DE VESTUARIO": "DISENO DE VESTUARIO",
    "ECONOMISTA": "ECONOMIA",
    "ABOGADO": "DERECHO",
    "ABOGADA": "DERECHO",
    "ABOGADO": "DERECHO",
    "ABOGADA": "DERECHO",
    "DOCTOR EN DERECHO": "DERECHO",
    "DOCTOR A EN DERECHO": "DERECHO",
    "DOCTOR EN CIENCIAS APLICADAS": "CIENCIAS APLICADAS",
    "DOCTOR EN EDUCACION": "EDUCACION",
    "ESPECIALISTA EN": "",
    "ADMINISTRADOR DE EMPRESAS": "ADMINISTRACION DE EMPRESAS",
    "ADMINISTRADOR Y GESTION DE EMPRESA": "ADMINISTRACION DE EMPRESAS",
    "CONTADOR PUBLICO": "CONTADURIA PUBLICA",
    "ECONOMISTA": "ECONOMIA",
    "ENFERMERO": "ENFERMERIA",
    "FISIOTERAPEUTA": "FISIOTERAPIA",
    "FONOAUDIOLOGO": "FONOAUDIOLOGIA",
    "MICROBIOLOGO": "MICROBIOLOGIA",
    "BIOINGENIERO": "BIOINGENIERIA",
    "MEDICO VETERINARIO": "MEDICINA VETERINARIA",
    "MEDICO": "MEDICINA",
    "ODONTOLOGO": "ODONTOLOGIA",
    "PSICOLOGO": "PSICOLOGIA",
    "QUIMICO": "QUIMICA",
    "QUIMICO FARMACEUTICO": "QUIMICA FARMACEUTICA",
    "TERAPEUTA RESPIRATORIO": "TERAPIA RESPIRATORIA",
    "TRABAJADOR SOCIAL": "TRABAJO SOCIAL",
    "COMUNICADOR SOCIAL": "COMUNICACION SOCIAL",
    "PUBLICISTA": "PUBLICIDAD",
    "POLITOLOGO": "POLITICA",
    "INGENIERIA ELECTRONICA": "ELECTRONICA",
    "INGENIERO ELECTRONICO": "ELECTRONICA",
    "INGENIERO DE SISTEMAS": "SISTEMAS",
    "INGENIERO INDUSTRIAL": "INDUSTRIAL",
    "INGENIERO EN ENERGIAS": "ENERGIAS",
    "LICENCIADO EN EDUCACION FISICA Y DEPORTE": "EDUCACION FISICA Y DEPORTE",
    "LICENCIADO EN EDUCACION INFANTIL": "EDUCACION INFANTIL",
    "LICENCIADO EN LENGUAS EXTRANJERAS INGLES FRANCES": "LENGUAS EXTRANJERAS INGLES FRANCES",
    "LICENCIADO EN LENGUAS EXTRANJERAS INGLES": "LENGUAS EXTRANJERAS INGLES",
    "TECNOLOGO REGENTE DE FARMACIA": "REGENCIA DE FARMACIA",
    "ESPECIALISTA EN GERENCIA FIANANCIERA": "GERENCIA FINANCIERA",
    "ESPECIALISTA EN GERENCIA TRIBUTARIA": "GESTION TRIBUTARIA",
    "ESPECIALISTA EN REVISORIA FISCAL": "REVISORIA FISCAL Y AUDITORIA",
    "INSTRUMENTADOR QUIRURGICO": "INSTRUMENTACION QUIRURGICA",
    "ESPECIALISTA EN DRONES": "DRONES",
    "ESPECIALISTA EN GERENCIA ESTRATEGICA DE TECNOLOGIA INFORMATICA": "GERENCIA ESTRATEGICA DE TECNOLOGIA EN INFORMATICA",
    "ESPECIALISTA EN GERENCIA DE LA SEGURIDAD Y SALUD EN EL TRABAJO": "SEGURIDAD Y SALUD EN EL TRABAJO",
  };
  if (aliases[name] !== undefined) return aliases[name];
  const degreePrefixes = [
    /^ESPECIALISTA (?:EN|DE) /,
    /^MAGISTER (?:EN|DE) /,
    /^MAGISTER /,
    /^DOCTOR (?:EN|DE) /,
    /^LICENCIADO(?: A)? (?:EN|DE) /,
    /^INGENIERO (?:EN|DE) /,
    /^INGENIERO /,
    /^PROFESIONAL (?:EN|DE) /,
    /^TECNOLOGO(?: A)? (?:EN|DE) /,
    /^TECNOLOGO /,
    /^TECNICO PROFESIONAL (?:EN|DE) /,
    /^TECNICO PROFESIONAL (?:EN|DE) /,
  ];
  for (const prefix of degreePrefixes) {
    if (prefix.test(name)) {
      name = name.replace(prefix, "");
      break;
    }
  }
  return name;
}

function expectedLocation(value: string) {
  const name = normalize(value);
  if (name.includes("ARMENIA")) return "ARMENIA";
  if (name.endsWith(" PALMIRA")) return "PALMIRA";
  if (name.endsWith(" CALI")) return "CALI";
  return "CALI";
}

function expectedModality(value: string) {
  const name = normalize(value);
  if (name.includes("PRESENCIAL Y VIRTUAL")) return "BOTH";
  if (name.endsWith(" VIRTUAL")) return "VIRTUAL";
  if (name.endsWith(" PRESENCIAL")) return "PRESENCIAL";
  return "ANY";
}

function expectedEducationLevel(value: string) {
  const name = normalize(value);
  if (name.startsWith("DOCTORADO ")) return "DOCTORADO";
  if (name.startsWith("MAESTRIA ")) return "MAESTRIA";
  if (name.startsWith("ESPECIALIZACION ")) return "ESPECIALIZACION";
  return null;
}

function educationLevelFor(value: string) {
  const name = normalize(value);
  if (name.startsWith("DOCTORADO ")) return "Doctorado";
  if (name.startsWith("MAESTRIA ")) return "Maestría";
  if (name.startsWith("ESPECIALIZACION ")) return "Especialización universitaria";
  if (name.startsWith("TECNICO PROFESIONAL ")) return "Técnica profesional";
  if (name.startsWith("TECNOLOGIA ")) return "Tecnológica";
  return "Universitaria";
}

function modalityFor(value: string) {
  const modality = expectedModality(value);
  if (modality === "BOTH") return "Presencial y Virtual";
  if (modality === "VIRTUAL") return "Virtual";
  return "Presencial";
}

function candidatesFor(course: CsvCourse, programs: Program[]) {
  const core = curricularCore(course.program);
  const location = expectedLocation(course.program);
  const modality = expectedModality(course.program);
  const educationLevel = expectedEducationLevel(course.program);
  return programs.filter((program) => {
    if (normalize(program.academic_level) !== normalize(course.level)) return false;
    if (educationLevel && !normalize(program.education_level).startsWith(educationLevel)) return false;
    if (officialCore(program.official_name) !== core) return false;
    const locations = program.locations.map(normalize);
    if (!locations.includes(location)) return false;
    if (modality === "VIRTUAL" && normalize(program.modality) !== "VIRTUAL") return false;
    if (modality === "PRESENCIAL" && normalize(program.modality) !== "PRESENCIAL") return false;
    return true;
  });
}

function readCourses(rows: string[][]): CsvCourse[] {
  const expectedHeader = ["Facultad", "Nivel", "Programa", "Semestre", "Cursos", "Créditos"];
  if (rows.length < 2 || expectedHeader.some((value, index) => normalize(rows[0][index]) !== normalize(value))) {
    throw new Error("El encabezado del CSV no coincide con la estructura esperada.");
  }
  return rows.slice(1).map((row, index) => {
    if (row.length !== 6) throw new Error(`La fila ${index + 2} tiene ${row.length} columnas; se esperaban 6.`);
    const periodMatch = row[3].match(/^(?:(Semestre|Módulo|Año|Cuatrimestre)\s*)?(\d+)$/i);
    const semester = Number(periodMatch?.[2]);
    const credits = Number(row[5]);
    const periodLabel = periodMatch?.[1] ? periodMatch[1][0].toLocaleUpperCase("es-CO") + periodMatch[1].slice(1).toLocaleLowerCase("es-CO") : "Semestre";
    if (!row[0] || !row[1] || !row[2] || !row[4] || !Number.isInteger(semester) || semester < 1 || !Number.isInteger(credits) || credits < 0) {
      throw new Error(`Datos incompletos o inválidos en fila ${index + 2}.`);
    }
    return { faculty: row[0], level: row[1], program: row[2], semester, periodLabel, course: row[4], credits, row: index + 2 };
  });
}

const rawCsv = await readFile(sourcePath, "utf8");
const csvRows = readCourses(parseCsv(rawCsv));
const sourceHash = createHash("sha256").update(rawCsv).digest("hex");
const grouped = new Map<string, CsvCourse[]>();
for (const course of csvRows) grouped.set(course.program, [...(grouped.get(course.program) ?? []), course]);

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL no está configurada");
const client = new pg.Client({ connectionString });
await client.connect();

try {
  const institutionResult = institutionIdArgument
    ? await client.query<{ id: number }>(`SELECT "Id" AS id FROM institutions WHERE "Id" = $1 AND is_enabled = true`, [Number(institutionIdArgument)])
    : await client.query<{ id: number }>(`SELECT "Id" AS id FROM institutions WHERE upper(official_name) = $1 ORDER BY "Id" LIMIT 1`, [institutionName]);
  if (!institutionResult.rowCount) throw new Error("No se encontró Universidad Santiago de Cali en el catálogo.");
  const institutionId = institutionResult.rows[0].id;
  const programResult = await client.query<Program>(
    `SELECT p."Id" AS id, p.official_name, p.local_name_override, p.modality, p.academic_level, p.education_level,
            f.name AS faculty,
            COALESCE(array_agg(DISTINCT l.municipality_name) FILTER (WHERE l.municipality_name IS NOT NULL), ARRAY[]::text[]) AS locations
     FROM academic_program_catalog p
     LEFT JOIN academic_faculties f ON f."Id" = p."AcademicFaculty_Id"
     LEFT JOIN program_offering_locations l ON l."AcademicProgramCatalogEntry_Id" = p."Id"
     WHERE p."Institution_Id" = $1 AND p.is_enabled = true AND p.official_status = 'ACTIVE'
     GROUP BY p."Id", f.name ORDER BY p."Id"`,
    [institutionId],
  );
  const programs = programResult.rows;
  const mappings = [...grouped.entries()].map(([curricularName, courses]) => {
    const candidates = candidatesFor(courses[0], programs);
    const facultyAligned = candidates.filter((candidate) => normalize(candidate.faculty ?? "") === normalize(courses[0].faculty));
    const resolved = facultyAligned.length ? facultyAligned : candidates;
    return { curricularName, courses, candidates: resolved, facultyMismatch: facultyAligned.length === 0 && candidates.length > 0 };
  });
  const isDuplicateOfferSet = (candidates: Program[], allowModalityVariants = false) => candidates.length > 1 && candidates.every((candidate) =>
    normalize(candidate.official_name) === normalize(candidates[0].official_name) &&
    (allowModalityVariants || candidate.modality === candidates[0].modality) &&
    candidate.education_level === candidates[0].education_level &&
    normalize(candidate.faculty ?? "") === normalize(candidates[0].faculty ?? "") &&
    JSON.stringify([...candidate.locations].map(normalize).sort()) === JSON.stringify([...candidates[0].locations].map(normalize).sort()),
  );
  const mapped = mappings.filter((item) => item.candidates.length === 1 || isDuplicateOfferSet(item.candidates, ["BOTH", "ANY"].includes(expectedModality(item.curricularName))));
  const ambiguous = mappings.filter((item) => item.candidates.length > 1 && !isDuplicateOfferSet(item.candidates, ["BOTH", "ANY"].includes(expectedModality(item.curricularName))));
  const unmatched = mappings.filter((item) => item.candidates.length === 0);
  const alreadyImportedResult = applying ? await client.query<{ id: number; curricular_program: string }>(
    `SELECT DISTINCT "AcademicProgramCatalogEntry_Id" AS id, snapshot->>'curricularProgram' AS curricular_program FROM curriculum_maps
     WHERE "Institution_Id" = $1 AND status = 'CURRENT' AND snapshot->>'sourceHash' = $2 AND snapshot->>'source' = $3`,
    [institutionId, sourceHash, sourceName],
  ) : { rows: [] as { id: number; curricular_program: string }[] };
  const alreadyImportedIds = new Set(alreadyImportedResult.rows.map(({ id }) => Number(id)));
  const alreadyImportedCurricula = new Set(alreadyImportedResult.rows.map(({ curricular_program }) => curricular_program));
  const pendingProgramRecords = mapped.reduce((count, mapping) => count + mapping.candidates.filter(({ id }) => !alreadyImportedIds.has(id)).length, 0)
    + (includeNoSnies ? unmatched.filter(({ curricularName }) => !alreadyImportedCurricula.has(curricularName)).length : 0);
  const duplicatedCourseRows = mappings.flatMap(({ curricularName, courses }) => {
    const keys = new Map<string, CsvCourse[]>();
    for (const course of courses) {
      const key = `${normalize(course.course)}::${course.credits}`;
      keys.set(key, [...(keys.get(key) ?? []), course]);
    }
    return [...keys.values()].filter((rowsForCourse) => rowsForCourse.length > 1).map((rowsForCourse) => ({
      program: curricularName,
      course: rowsForCourse[0].course,
      rows: rowsForCourse.map(({ row, semester }) => ({ row, semester })),
    }));
  });

  console.log(JSON.stringify({
    mode: applying ? "apply" : "dry-run",
    includeNoSnies,
    institutionId,
    source: sourceName,
    sourceHash,
    csvRows: csvRows.length,
    csvPrograms: grouped.size,
    mappedPrograms: mapped.length,
    alreadyImportedProgramRecords: alreadyImportedIds.size,
    pendingProgramRecords,
    ambiguousPrograms: ambiguous.map(({ curricularName, candidates }) => ({ curricularName, candidates: candidates.map(({ id, official_name, modality, locations }) => ({ id, official_name, modality, locations })) })),
    unmatchedPrograms: unmatched.map(({ curricularName, courses }) => ({ curricularName, faculty: courses[0].faculty, level: courses[0].level, courses: courses.length, willCreateLocalRecord: includeNoSnies })),
    facultyMismatches: mapped.filter(({ facultyMismatch }) => facultyMismatch).map(({ curricularName, candidates, courses }) => ({ curricularName, csvFaculty: courses[0].faculty, catalogFaculty: candidates[0].faculty, programId: candidates[0].id })),
    duplicateCourseRows: duplicatedCourseRows,
    ...(!applying ? { plan: mapped.map(({ curricularName, courses, candidates }) => ({ curricularName, programIds: candidates.map(({ id }) => id), courses: courses.length, periods: Math.max(...courses.map(({ semester }) => semester)) })) } : {}),
  }, null, 2));

  if (!applying) process.exitCode = 0;
  else {
    if (ambiguous.length) {
      throw new Error("Se cancela la importación: hay coincidencias de programas ambiguas.");
    }
    const creatorResult = await client.query<{ id: number }>(
      `SELECT "CreatedBy_User_Id" AS id FROM curriculum_maps WHERE "Institution_Id" = $1 ORDER BY created_at LIMIT 1`,
      [institutionId],
    );
    const creatorId = creatorResult.rows[0]?.id;
    if (!creatorId) throw new Error("No se encontró una persona creadora válida para registrar las mallas.");
    await client.query("BEGIN");
    const existingCourses = await client.query<{ id: number; course_name: string; credits: number }>(
      `SELECT "Id" AS id, course_name, credits FROM academic_course_catalog WHERE "Institution_Id" = $1`,
      [institutionId],
    );
    const courseIndex = new Map<string, number>();
    for (const course of existingCourses.rows) courseIndex.set(`${normalize(course.course_name)}::${course.credits}`, course.id);
    let insertedCourses = 0;
    let createdMaps = 0;
    let localProgramsCreated = 0;
    let linkedCourses = 0;

    const importMappings = [...mapped, ...(includeNoSnies ? unmatched : [])];
    for (const mapping of importMappings) {
      const courses = mapping.courses;
      const periodCount = Math.max(...courses.map(({ semester }) => semester));
      const periodLabels = [...new Set(courses.map(({ periodLabel }) => periodLabel))];
      if (periodLabels.length !== 1) throw new Error(`La malla de ${mapping.curricularName} mezcla tipos de período: ${periodLabels.join(", ")}.`);
      const periodLabel = periodLabels[0];
      const targetFaculty = await client.query<{ id: number }>(
        `SELECT "Id" AS id FROM academic_faculties WHERE "Institution_Id" = $1 AND lower(name) = lower($2) LIMIT 1`,
        [institutionId, courses[0].faculty],
      );
      if (!targetFaculty.rowCount) throw new Error(`No existe la facultad ${courses[0].faculty} en el catálogo USC.`);
      const occurrenceCounts = new Map<string, number>();
      for (const course of courses) {
        const key = `${normalize(course.course)}::${course.credits}`;
        occurrenceCounts.set(key, (occurrenceCounts.get(key) ?? 0) + 1);
      }

      const targets: Program[] = [...mapping.candidates];
      if (mapping.candidates.length === 0 && includeNoSnies) {
        const curricularName = mapping.curricularName;
        const recordHash = createHash("sha256").update(`${institutionId}:${normalize(curricularName)}`).digest("hex").slice(0, 20).toUpperCase();
        const sniesCode = `SIN-SNIES-${recordHash}`;
        const localProgram = await client.query<{ id: number }>(
          `INSERT INTO academic_program_catalog
             ("Institution_Id", "AcademicFaculty_Id", snies_code, official_name, normalized_name, official_status,
              academic_level, education_level, modality, source_kind, source_record_id, verification_evidence,
              is_enabled, version, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, 'ACTIVE', $6, $7, $8, 'MANUAL_VERIFIED', $9, $10, true, 1, now(), now())
           ON CONFLICT ("Institution_Id", snies_code) DO NOTHING
           RETURNING "Id" AS id`,
          [institutionId, targetFaculty.rows[0].id, sniesCode, curricularName, normalize(curricularName), mapping.courses[0].level,
            educationLevelFor(curricularName), modalityFor(curricularName), `curriculum-import:${institutionId}:${recordHash}`,
            `Registro curricular local importado desde ${sourceName} (SHA-256: ${sourceHash}). No se encontró un registro de programa activo que coincidiera para asociar. ACTIVE indica disponibilidad curricular local y no certifica vigencia ni aprobación oficial del programa.`],
        );
        let programId = localProgram.rows[0]?.id;
        if (programId) localProgramsCreated += 1;
        else {
          const existingLocalProgram = await client.query<{ id: number }>(
            `SELECT "Id" AS id FROM academic_program_catalog WHERE "Institution_Id" = $1 AND snies_code = $2`,
            [institutionId, sniesCode],
          );
          programId = existingLocalProgram.rows[0]?.id;
          if (!programId) throw new Error(`No se pudo resolver el registro local ${curricularName}.`);
        }
        const municipality = expectedLocation(curricularName) === "PALMIRA" ? "Palmira" : expectedLocation(curricularName) === "ARMENIA" ? "Armenia" : "Cali";
        await client.query(
          `INSERT INTO program_offering_locations ("AcademicProgramCatalogEntry_Id", department_name, municipality_name, created_at)
           VALUES ($1, 'Valle del Cauca', $2, now()) ON CONFLICT ("AcademicProgramCatalogEntry_Id", department_name, municipality_name) DO NOTHING`,
          [programId, municipality],
        );
        targets.push({ id: programId, official_name: curricularName, local_name_override: null, modality: modalityFor(curricularName), academic_level: mapping.courses[0].level, education_level: educationLevelFor(curricularName), faculty: mapping.courses[0].faculty, locations: [municipality] });
      }

      for (const program of targets) {
        const programId = program.id;
        if (alreadyImportedIds.has(programId)) continue;
        await client.query(`UPDATE academic_program_catalog SET "AcademicFaculty_Id" = $1 WHERE "Id" = $2`, [targetFaculty.rows[0].id, programId]);
        await client.query(
          `INSERT INTO program_curricular_configurations ("AcademicProgramCatalogEntry_Id", "Institution_Id", period_count, period_label, document_label, created_at, updated_at)
           VALUES ($1, $2, $3, $4, 'Plan de Curso', now(), now())
           ON CONFLICT ("AcademicProgramCatalogEntry_Id") DO UPDATE SET "Institution_Id" = EXCLUDED."Institution_Id", period_count = EXCLUDED.period_count, period_label = EXCLUDED.period_label, updated_at = now()`,
          [programId, institutionId, periodCount, periodLabel],
        );
        if (!program.local_name_override) {
          await client.query(`UPDATE academic_program_catalog SET local_name_override = $1 WHERE "Id" = $2 AND local_name_override IS NULL`, [mapping.curricularName, programId]);
        }

        const latest = await client.query<{ version: number }>(
          `SELECT COALESCE(MAX(version), 0) AS version FROM curriculum_maps WHERE "AcademicProgramCatalogEntry_Id" = $1`,
          [programId],
        );
        await client.query(
          `UPDATE curriculum_maps SET status = 'OBSOLETE', updated_at = now()
           WHERE "AcademicProgramCatalogEntry_Id" = $1 AND status IN ('DRAFT', 'CURRENT')`,
          [programId],
        );
        const mapResult = await client.query<{ id: number }>(
          `INSERT INTO curriculum_maps ("Institution_Id", "AcademicProgramCatalogEntry_Id", version, status, title, snapshot, "CreatedBy_User_Id", created_at, updated_at)
           VALUES ($1, $2, $3, 'CURRENT', $4, $5::jsonb, $6, now(), now()) RETURNING "Id" AS id`,
          [institutionId, programId, Number(latest.rows[0].version) + 1, `Malla académica · ${mapping.curricularName}`, JSON.stringify({ source: sourceName, sourceHash, importedAt: new Date().toISOString(), curricularProgram: mapping.curricularName, courses: courses.length }), creatorId],
        );
        const mapId = mapResult.rows[0].id;
        createdMaps += 1;
        const termIds = new Map<number, number>();
        for (let semester = 1; semester <= periodCount; semester += 1) {
          const termResult = await client.query<{ id: number }>(
            `INSERT INTO curriculum_map_terms ("CurriculumMap_Id", number, label) VALUES ($1, $2, $3) RETURNING "Id" AS id`,
            [mapId, semester, `${periodLabel} ${semester}`],
          );
          termIds.set(semester, termResult.rows[0].id);
        }
        await client.query(`DELETE FROM program_course_catalog_links WHERE "AcademicProgramCatalogEntry_Id" = $1`, [programId]);
        for (const course of courses) {
          const key = `${normalize(course.course)}::${course.credits}`;
          const duplicated = (occurrenceCounts.get(key) ?? 0) > 1;
          let courseId = duplicated ? undefined : courseIndex.get(key);
          if (!courseId) {
            const createdCourse = await client.query<{ id: number }>(
              `INSERT INTO academic_course_catalog ("Institution_Id", course_name, credits, is_enabled, created_at, updated_at)
               VALUES ($1, $2, $3, true, now(), now()) RETURNING "Id" AS id`,
              [institutionId, course.course, course.credits],
            );
            courseId = createdCourse.rows[0].id;
            if (!duplicated) courseIndex.set(key, courseId);
            insertedCourses += 1;
          }
          await client.query(
            `INSERT INTO program_course_catalog_links ("AcademicProgramCatalogEntry_Id", "AcademicCourseCatalog_Id", created_at)
             VALUES ($1, $2, now()) ON CONFLICT ("AcademicProgramCatalogEntry_Id", "AcademicCourseCatalog_Id") DO NOTHING`,
            [programId, courseId],
          );
          const termId = termIds.get(course.semester);
          if (!termId) throw new Error(`No existe semestre ${course.semester} para ${mapping.curricularName}.`);
          await client.query(
            `INSERT INTO curriculum_map_courses ("CurriculumMap_Id", "CurriculumMapTerm_Id", "AcademicCourseCatalog_Id", type, position)
             VALUES ($1, $2, $3, 'REQUIRED', $4)`,
            [mapId, termId, courseId, course.row],
          );
          linkedCourses += 1;
        }
      }
    }
    await client.query("COMMIT");
    console.log(JSON.stringify({ applied: true, institutionId, mappedPrograms: mapped.length, localProgramsCreated, createdMaps, linkedCourses, insertedCourses, unmatchedPrograms: includeNoSnies ? [] : unmatched.map(({ curricularName }) => curricularName) }, null, 2));
  }
} catch (error) {
  if (applying) await client.query("ROLLBACK").catch(() => undefined);
  throw error;
} finally {
  await client.end();
}
