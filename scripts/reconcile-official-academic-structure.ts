import pg from "pg";

type InstitutionConfig = {
  id: number;
  faculties: Array<{ code: string; name: string }>;
  rules: Array<{ code: string; terms: string[] }>;
  source: string;
};

const configs: InstitutionConfig[] = [
  {
    id: 421,
    source: "https://www.usc.edu.co/pregrados/",
    faculties: [
      { code: "SAL", name: "Facultad de Salud" },
      { code: "DER", name: "Facultad de Derecho" },
      { code: "ING", name: "Facultad de Ingeniería" },
      { code: "EDU", name: "Facultad de Educación" },
      { code: "BAS", name: "Facultad de Ciencias Básicas" },
      { code: "HUA", name: "Facultad de Humanidades y Artes" },
      { code: "ECO", name: "Facultad de Ciencias Económicas y Empresariales" },
    ],
    rules: [
      { code: "DER", terms: ["DERECHO", "ABOGAD", "CIENCIA POLITICA", "POLITOLOG", "CRIMINOLOG", "GESTION POLITICA", "GESTION PUBLICA"] },
      { code: "ING", terms: ["INGENIER", "BIOINGEN", "SISTEMA", "TECNOLOG", "DRONES", "INFORMATICA", "PRODUCCION"] },
      { code: "EDU", terms: ["LICENCIATURA", "LICENCIAD", "EDUCACION", "ENSENANZA", "PEDAGOGIA", "DEPORTE", "FORMACION"] },
      { code: "HUA", terms: ["COMUNICADOR", "COMUNICACION", "PUBLICIDAD", "PUBLICIST", "TRABAJO SOCIAL", "TRABAJADOR", "ARTES", "CIENCIAS SOCIALES", "ESPANOL Y LITERATURA", "DESARROLLO HUMANO", "PROYECTOS SOCIALES"] },
      { code: "ECO", terms: ["ADMINISTR", "MERCADEO", "ECONOM", "CONTADOR", "FINANZAS", "EMPRESARIAL", "LOGISTICA", "GERENCIA", "OPERACIONES", "REVISION", "REVISORIA", "FORMADOR DE EMPRESARIOS"] },
      { code: "BAS", terms: ["MICROBIO", "QUIMIC", "VETERIN", "CIENCIAS APLICADAS", "CONTAMINACION AMBIENTAL", "IMPACTO AMBIENTAL"] },
      { code: "SAL", terms: ["MEDIC", "ENFERMER", "FISIOTER", "ODONTO", "PSICOLOG", "FONOAUDIO", "TERAPIA RESPIR", "TERAPEUT", "INSTRUMENTACION QUIR", "INSTRUMENTADOR", "MECANICA DENTAL", "REGENCIA DE FARMACIA", "ATENCION PREHOSPITAL", "AUDITORIA EN SALUD", "AUDITORIA DE SERVICIOS DE SALUD", "BIOMATERIALES", "FARMACEUTICA", "SALUD OCUPACIONAL"] },
    ],
  },
  {
    id: 685,
    source: "https://usbcali.edu.co/facultad/",
    faculties: [
      { code: "AAD", name: "Facultad de Arquitectura, Arte y Diseño" },
      { code: "CE", name: "Facultad de Ciencias Económicas" },
      { code: "CHS", name: "Facultad de Ciencias Humanas y Sociales" },
      { code: "DCP", name: "Facultad de Derecho y Ciencias Políticas" },
      { code: "ING", name: "Facultad de Ingeniería" },
      { code: "FCF", name: "Escuela de F.C.F" },
    ],
    rules: [
      { code: "DCP", terms: ["DERECHO", "ABOGAD", "GOBIERNO", "RELACIONES INTERNACIONALES", "POLITIC", "SEGURIDAD SOCIAL", "DESARROLLO TERRITORIAL"] },
      { code: "ING", terms: ["INGENIER", "SISTEMA", "MATERIALES", "TECNOLOG", "SOFTWARE", "BIOTECNOLOG", "PROCESOS PRODUCTIVOS", "GESTION INTEGRAL DE PROYECTOS", "GESTION DE PLANTAS INDUSTRIALES", "MULTIMEDIA", "GERENCIA DE PROYECTOS"] },
      { code: "AAD", terms: ["ARQUITECT", "DISEÑO", "VESTUARIO", "CULINARIA", "GASTRONOM", "DANZA", "CONSTRUCCION", "PROYECTO URBANO"] },
      { code: "CE", terms: ["ADMINISTR", "ECONOM", "FINANZAS", "MERCADEO", "CONTADOR", "NEGOCIOS", "TURISTIC", "COSTOS", "PORTUARIA"] },
      { code: "FCF", terms: ["GESTION DEPORTIVA", "EDUCACION FISICA", "PREPARACION FISICA"] },
      { code: "CHS", terms: ["PSICOLOG", "PSICOSOCIAL", "LICENCIAD", "EDUCACION", "LITERATURA", "LENGUA", "CIENCIAS SOCIALES", "FILOSOF", "RELIGIOS", "GERONTO", "COOPERACION INTERNACIONAL", "GERENCIA SOCIAL", "FRANCISCANO", "INVESTIGACION EDUCATIVA", "SERVICIOS EDUCATIVOS", "EVALUACION DEL APRENDIZAJE", "EVALUACION DEL LOGRO", "CLINICA DE LA INFANCIA"] },
    ],
  },
];

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
}

function facultyFor(name: string, rules: InstitutionConfig["rules"]) {
  const normalized = normalize(name);
  return rules.find((rule) => rule.terms.some((term) => normalized.includes(normalize(term))))?.code ?? null;
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL no está configurada");

const client = new pg.Client({ connectionString });
await client.connect();
try {
  await client.query("BEGIN");
  const summary: Array<{ institutionId: number; faculties: number; assigned: number; unmatched: number }> = [];

  for (const config of configs) {
    const facultyIds = new Map<string, number>();
    for (const faculty of config.faculties) {
      const result = await client.query<{ Id: number }>(
        `INSERT INTO academic_faculties ("Institution_Id", code, name, is_enabled, created_at, updated_at)
         VALUES ($1, $2, $3, true, now(), now())
         ON CONFLICT ("Institution_Id", code) DO UPDATE SET name = EXCLUDED.name, is_enabled = true, updated_at = now()
         RETURNING "Id"`,
        [config.id, faculty.code, faculty.name],
      );
      facultyIds.set(faculty.code, result.rows[0].Id);
    }
    await client.query(
      `UPDATE academic_faculties
       SET is_enabled = false, updated_at = now()
       WHERE "Institution_Id" = $1 AND code <> ALL($2::text[]) AND is_enabled = true`,
      [config.id, config.faculties.map(({ code }) => code)],
    );

    const programs = await client.query<{ id: number; official_name: string }>(
      `SELECT "Id" AS id, official_name FROM academic_program_catalog
       WHERE "Institution_Id" = $1 AND is_enabled = true`,
      [config.id],
    );
    let assigned = 0;
    let unmatched = 0;
    for (const program of programs.rows) {
      const code = facultyFor(program.official_name, config.rules);
      if (!code) {
        unmatched += 1;
        continue;
      }
      await client.query(
        `UPDATE academic_program_catalog
         SET "AcademicFaculty_Id" = $1, updated_at = now(), version = version + 1
         WHERE "Id" = $2 AND ("AcademicFaculty_Id" IS DISTINCT FROM $1)`,
        [facultyIds.get(code), program.id],
      );
      assigned += 1;
    }
    summary.push({ institutionId: config.id, faculties: facultyIds.size, assigned, unmatched });
  }

  await client.query("COMMIT");
  console.log(JSON.stringify({ source: configs.map(({ id, source }) => ({ id, source })), summary }, null, 2));
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}
