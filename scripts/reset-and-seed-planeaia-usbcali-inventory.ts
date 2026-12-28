import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.ts";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL no está configurada");

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const institutionId = 685;

type SpaceType =
  | "CLASSROOM"
  | "LABORATORY"
  | "SPORTS"
  | "COURT"
  | "POOL"
  | "GYM"
  | "AUDITORIUM"
  | "MUSIC";
type ResourceCategory =
  | "AMBIENT"
  | "LABORATORY"
  | "AUDIOVISUAL"
  | "SOFTWARE"
  | "INSTRUMENT"
  | "EQUIPMENT"
  | "SUPPLY";

type SpaceSeed = {
  code: string;
  name: string;
  type: SpaceType;
  capacity: number;
  locationLabel: string;
  alignedCourses: string[];
};
type ResourceSeed = {
  name: string;
  category: ResourceCategory;
  unit: string;
  quantityAvailable: number | null;
  alignedCourses: string[];
};

const spaces: SpaceSeed[] = [
  ...["101", "102"].map((number) => ({
    code: `CER-A-${number}`,
    name: `Aula Los Cerezos ${number}`,
    type: "CLASSROOM" as const,
    capacity: 40,
    locationLabel: "Edificio Los Cerezos",
    alignedCourses: ["humanística", "derecho", "ciencias sociales"],
  })),
  ...["101", "102", "103", "104"].map((number) => ({
    code: `HOR-A-${number}`,
    name: `Aula Horizontes ${number}`,
    type: "CLASSROOM" as const,
    capacity: 36,
    locationLabel: "Edificio Horizontes",
    alignedCourses: ["psicología", "arquitectura", "educación", "arte"],
  })),
  ...["101", "102", "103", "104"].map((number) => ({
    code: `PAL-A-${number}`,
    name: `Aula Las Palmas ${number}`,
    type: "CLASSROOM" as const,
    capacity: 45,
    locationLabel: "Edificio Las Palmas",
    alignedCourses: ["diseño", "taller", "bienestar institucional"],
  })),
  ...["101", "102", "103", "104", "105", "106"].map((number) => ({
    code: `CED-A-${number}`,
    name: `Aula El Cedro ${number}`,
    type: "CLASSROOM" as const,
    capacity: 40,
    locationLabel: "Edificio El Cedro",
    alignedCourses: ["ingeniería", "derecho", "posgrados"],
  })),
  ...["101", "102", "103", "104", "105", "106"].map((number) => ({
    code: `LAG-A-${number}`,
    name: `Aula El Lago ${number}`,
    type: "CLASSROOM" as const,
    capacity: 40,
    locationLabel: "Edificio El Lago",
    alignedCourses: ["economía", "idiomas", "ciencias económicas"],
  })),
  ...["101", "102"].map((number) => ({
    code: `FAR-A-${number}`,
    name: `Sala de microcomputadores Farallones ${number}`,
    type: "LABORATORY" as const,
    capacity: 30,
    locationLabel: "Edificio Farallones",
    alignedCourses: ["programación", "software", "analítica de datos"],
  })),
  ...["101", "102"].map((number) => ({
    code: `NAR-A-${number}`,
    name: `Aula Los Naranjos ${number}`,
    type: "CLASSROOM" as const,
    capacity: 35,
    locationLabel: "Edificio Los Naranjos",
    alignedCourses: ["industrial", "materiales", "agroindustrial"],
  })),
  ...["101", "102"].map((number) => ({
    code: `UMB-A-${number}`,
    name: `Aula Parque Tecnológico ${number}`,
    type: "CLASSROOM" as const,
    capacity: 30,
    locationLabel: "La Umbría / Parque Tecnológico",
    alignedCourses: ["innovación", "emprendimiento", "tecnologías"],
  })),
  {
    code: "FAR-LAB-SW-01",
    name: "Laboratorio de Software I",
    type: "LABORATORY",
    capacity: 30,
    locationLabel: "Edificio Farallones",
    alignedCourses: ["Laboratorio de Software I, II y III", "programación", "web", "móviles"],
  },
  {
    code: "FAR-LAB-NET-01",
    name: "Laboratorio de Redes y Ciberseguridad",
    type: "LABORATORY",
    capacity: 28,
    locationLabel: "Edificio Farallones",
    alignedCourses: ["sistemas operativos y redes", "redes de datos", "seguridad informática"],
  },
  {
    code: "HOR-LAB-FIS-01",
    name: "Laboratorio de Física y Electromagnetismo",
    type: "LABORATORY",
    capacity: 28,
    locationLabel: "Edificio Horizontes",
    alignedCourses: ["física mecánica", "física de electromagnetismo", "ondas y oscilaciones"],
  },
  {
    code: "HOR-LAB-ELE-01",
    name: "Laboratorio de Electrónica y Sistemas Digitales",
    type: "LABORATORY",
    capacity: 28,
    locationLabel: "Edificio Horizontes",
    alignedCourses: ["circuitos", "electrónica", "sistemas digitales", "automatización"],
  },
  {
    code: "NAR-LAB-QUI-01",
    name: "Laboratorio de Química y Biología",
    type: "LABORATORY",
    capacity: 24,
    locationLabel: "Edificio Los Naranjos",
    alignedCourses: ["química", "biología", "bioquímica", "microbiología"],
  },
  {
    code: "NAR-LAB-MAT-01",
    name: "Laboratorio de Materiales e Industrial",
    type: "LABORATORY",
    capacity: 24,
    locationLabel: "Edificio Los Naranjos",
    alignedCourses: ["materiales en ingeniería", "ingeniería industrial", "procesos"],
  },
  {
    code: "NAR-LAB-ARQ-01",
    name: "Laboratorio de Arquitectura y Construcción",
    type: "LABORATORY",
    capacity: 24,
    locationLabel: "Edificio Los Naranjos",
    alignedCourses: ["arquitectura", "construcción", "diseño proyectual"],
  },
  {
    code: "HIG-LAB-BIO-01",
    name: "Laboratorio de Biotecnología y Agroindustria",
    type: "LABORATORY",
    capacity: 24,
    locationLabel: "Edificio Los Higuerones",
    alignedCourses: ["ingeniería biológica", "agroindustrial", "biotecnología"],
  },
  {
    code: "HIG-LAB-BME-01",
    name: "Laboratorio de Biomédica y Bioinstrumentación",
    type: "LABORATORY",
    capacity: 24,
    locationLabel: "Edificio Los Higuerones",
    alignedCourses: ["ingeniería biomédica", "bioinstrumentación", "biomecánica"],
  },
  {
    code: "PAL-TAL-DIS-01",
    name: "Taller de Diseño y Prototipado",
    type: "LABORATORY",
    capacity: 30,
    locationLabel: "Edificio Las Palmas",
    alignedCourses: ["diseño", "prototipado", "creación digital", "videojuegos"],
  },
  {
    code: "UMB-LAB-COC-01",
    name: "Laboratorio de Cocina",
    type: "LABORATORY",
    capacity: 24,
    locationLabel: "La Umbría / Parque Tecnológico",
    alignedCourses: ["ciencias culinarias", "preparación de alimentos", "gastronomía"],
  },
  {
    code: "UMB-LAB-BEB-01",
    name: "Laboratorio de Bebidas y Enología",
    type: "LABORATORY",
    capacity: 20,
    locationLabel: "La Umbría / Parque Tecnológico",
    alignedCourses: ["enología y bebidas", "química culinaria", "gastronomía"],
  },
  {
    code: "PAL-COL-01",
    name: "Coliseo Cubierto",
    type: "SPORTS",
    capacity: 500,
    locationLabel: "Edificio Las Palmas",
    alignedCourses: ["deporte formativo", "gestión deportiva", "preparación física"],
  },
  {
    code: "EXT-CAN-FUT-01",
    name: "Cancha Reglamentaria",
    type: "COURT",
    capacity: 300,
    locationLabel: "Zona deportiva exterior",
    alignedCourses: ["fútbol", "entrenamiento técnico-táctico", "deporte formativo"],
  },
  {
    code: "EXT-CAN-MUL-01",
    name: "Cancha Múltiple 1",
    type: "COURT",
    capacity: 80,
    locationLabel: "Zona deportiva exterior",
    alignedCourses: ["deporte formativo", "bienestar institucional"],
  },
  {
    code: "EXT-CAN-MUL-02",
    name: "Cancha Múltiple 2",
    type: "COURT",
    capacity: 80,
    locationLabel: "Zona deportiva exterior",
    alignedCourses: ["deporte formativo", "bienestar institucional"],
  },
  {
    code: "EXT-CAN-TEN-01",
    name: "Canchas de Tenis",
    type: "COURT",
    capacity: 40,
    locationLabel: "Zona deportiva exterior",
    alignedCourses: ["deporte formativo", "gestión deportiva"],
  },
  {
    code: "EXT-PIS-01",
    name: "Piscina",
    type: "POOL",
    capacity: 60,
    locationLabel: "Zona deportiva exterior",
    alignedCourses: ["deporte formativo", "preparación física"],
  },
  {
    code: "EXT-GYM-01",
    name: "Gimnasio al Aire Libre",
    type: "GYM",
    capacity: 40,
    locationLabel: "Zona deportiva exterior",
    alignedCourses: ["preparación física", "bienestar institucional"],
  },
  {
    code: "CER-AUD-01",
    name: "Auditorio Central",
    type: "AUDITORIUM",
    capacity: 500,
    locationLabel: "Edificio Los Cerezos",
    alignedCourses: ["eventos académicos", "conferencias", "sustentaciones"],
  },
  {
    code: "CED-AUD-01",
    name: "Auditorio El Cedro",
    type: "AUDITORIUM",
    capacity: 180,
    locationLabel: "Edificio El Cedro",
    alignedCourses: ["ingeniería", "derecho", "posgrados"],
  },
  {
    code: "LAG-AUD-01",
    name: "Auditorio El Lago",
    type: "AUDITORIUM",
    capacity: 180,
    locationLabel: "Edificio El Lago",
    alignedCourses: ["economía", "idiomas", "eventos académicos"],
  },
  {
    code: "BIB-AUD-01",
    name: "Biblioteca - Sala Audiovisual",
    type: "AUDITORIUM",
    capacity: 80,
    locationLabel: "Biblioteca San Buenaventura y San Francisco",
    alignedCourses: ["investigación", "humanística", "todas las áreas"],
  },
  {
    code: "PAL-TEA-01",
    name: "Teatrino",
    type: "AUDITORIUM",
    capacity: 120,
    locationLabel: "Edificio Las Palmas",
    alignedCourses: ["arte", "danza y performance", "eventos culturales"],
  },
  {
    code: "UMB-MUS-01",
    name: "Salón de Música",
    type: "MUSIC",
    capacity: 40,
    locationLabel: "La Umbría / Parque Tecnológico",
    alignedCourses: ["música", "arte", "danza y performance"],
  },
  {
    code: "CAP-01",
    name: "Capilla Jesucristo El Maestro",
    type: "AUDITORIUM",
    capacity: 180,
    locationLabel: "Capilla del campus",
    alignedCourses: ["identidad institucional", "franciscanismo", "humanística"],
  },
];

const resources: ResourceSeed[] = [
  { name: "Visual Studio Code", category: "SOFTWARE", unit: "licencias", quantityAvailable: 100, alignedCourses: ["programación", "software", "web"] },
  { name: "Python y Anaconda", category: "SOFTWARE", unit: "licencias", quantityAvailable: 100, alignedCourses: ["programación", "analítica de datos", "inteligencia artificial"] },
  { name: "MATLAB y Simulink", category: "SOFTWARE", unit: "licencias", quantityAvailable: 40, alignedCourses: ["señales", "control", "electrónica", "métodos numéricos"] },
  { name: "Cisco Packet Tracer", category: "SOFTWARE", unit: "licencias", quantityAvailable: 60, alignedCourses: ["redes de datos", "sistemas operativos y redes", "ciberseguridad"] },
  { name: "AutoCAD y Revit", category: "SOFTWARE", unit: "licencias", quantityAvailable: 40, alignedCourses: ["arquitectura", "construcción", "diseño"] },
  { name: "SolidWorks", category: "SOFTWARE", unit: "licencias", quantityAvailable: 30, alignedCourses: ["diseño de ingeniería", "industrial", "materiales"] },
  { name: "SPSS", category: "SOFTWARE", unit: "licencias", quantityAvailable: 40, alignedCourses: ["estadística", "psicología", "investigación"] },
  { name: "Blender y Unity", category: "SOFTWARE", unit: "licencias", quantityAvailable: 30, alignedCourses: ["creación digital", "videojuegos", "animación"] },
  { name: "Computador de laboratorio", category: "EQUIPMENT", unit: "unidades", quantityAvailable: 120, alignedCourses: ["programación", "software", "analítica", "diseño"] },
  { name: "Proyector multimedia", category: "AUDIOVISUAL", unit: "unidades", quantityAvailable: 25, alignedCourses: ["todas las áreas"] },
  { name: "Sistema de audio portátil", category: "AUDIOVISUAL", unit: "unidades", quantityAvailable: 8, alignedCourses: ["eventos", "música", "danza y performance"] },
  { name: "Cámara de video", category: "AUDIOVISUAL", unit: "unidades", quantityAvailable: 10, alignedCourses: ["multimedia", "videojuegos", "comunicación"] },
  { name: "Micrófono inalámbrico", category: "AUDIOVISUAL", unit: "unidades", quantityAvailable: 20, alignedCourses: ["eventos", "música", "presentaciones"] },
  { name: "Kit de laboratorio de física", category: "LABORATORY", unit: "kits", quantityAvailable: 10, alignedCourses: ["física mecánica", "electromagnetismo", "ondas"] },
  { name: "Kit de química general", category: "LABORATORY", unit: "kits", quantityAvailable: 8, alignedCourses: ["química", "química culinaria", "materiales"] },
  { name: "Kit de biología y microbiología", category: "LABORATORY", unit: "kits", quantityAvailable: 8, alignedCourses: ["biología", "microbiología", "biotecnología"] },
  { name: "Kit de electrónica y Arduino", category: "INSTRUMENT", unit: "kits", quantityAvailable: 20, alignedCourses: ["electrónica", "sistemas digitales", "embebidos"] },
  { name: "Kit de redes con router y switch", category: "INSTRUMENT", unit: "kits", quantityAvailable: 12, alignedCourses: ["redes de datos", "ciberseguridad"] },
  { name: "Multímetro digital", category: "INSTRUMENT", unit: "unidades", quantityAvailable: 20, alignedCourses: ["circuitos", "electrónica", "instrumentación"] },
  { name: "Osciloscopio", category: "INSTRUMENT", unit: "unidades", quantityAvailable: 10, alignedCourses: ["señales", "electrónica", "física"] },
  { name: "Fuente de poder regulada", category: "EQUIPMENT", unit: "unidades", quantityAvailable: 16, alignedCourses: ["circuitos", "electrónica", "laboratorio"] },
  { name: "Kit de sensores y adquisición de datos", category: "INSTRUMENT", unit: "kits", quantityAvailable: 12, alignedCourses: ["biomédica", "automatización", "instrumentación industrial"] },
  { name: "Kit de biomateriales y bioinstrumentación", category: "LABORATORY", unit: "kits", quantityAvailable: 8, alignedCourses: ["ingeniería biomédica", "biomateriales", "bioinstrumentación"] },
  { name: "Kit de materiales y prototipado", category: "SUPPLY", unit: "kits", quantityAvailable: 20, alignedCourses: ["materiales", "diseño", "prototipado"] },
  { name: "Elementos de protección personal", category: "SUPPLY", unit: "kits", quantityAvailable: 50, alignedCourses: ["laboratorios", "talleres", "cocina"] },
  { name: "Reactivos de laboratorio", category: "SUPPLY", unit: "kits", quantityAvailable: 20, alignedCourses: ["química", "biología", "agroindustrial"] },
  { name: "Material de dibujo y maquetación", category: "SUPPLY", unit: "kits", quantityAvailable: 30, alignedCourses: ["arquitectura", "diseño", "arte"] },
  { name: "Insumos de cocina y panadería", category: "SUPPLY", unit: "kits", quantityAvailable: 20, alignedCourses: ["gastronomía", "cocina", "panadería"] },
  { name: "Instrumental de medición industrial", category: "INSTRUMENT", unit: "kits", quantityAvailable: 10, alignedCourses: ["industrial", "procesos", "calidad"] },
  { name: "Balanzas de precisión", category: "INSTRUMENT", unit: "unidades", quantityAvailable: 8, alignedCourses: ["química", "biología", "gastronomía"] },
];

function courseSignals(courseNames: string[]) {
  const all = courseNames.join(" ").toLocaleLowerCase("es-CO");
  return {
    systems: /programación|software|redes|datos|computación|ciberseguridad/.test(all),
    engineering: /ingeniería|electrónica|circuitos|industrial|materiales/.test(all),
    sciences: /física|química|biología|biomédica|biotecnología/.test(all),
    architectureAndDesign: /arquitectura|diseño|prototip|construcción|animación/.test(all),
    sports: /deporte|fútbol|preparación física|entrenamiento/.test(all),
    cultureAndGastronomy: /música|danza|arte|gastronomía|cocina|bebidas/.test(all),
  };
}

try {
  const [institution, operator, publishedMaps] = await Promise.all([
    prisma.institution.findUnique({
      where: { id: institutionId },
      select: { id: true, officialName: true },
    }),
    prisma.user.findFirst({
      where: { globalRoles: { some: { role: { code: "SUPERADMIN" } } } },
      select: { id: true },
      orderBy: { id: "asc" },
    }),
    prisma.curriculumMap.findMany({
      where: { institutionId, status: "CURRENT" },
      select: {
        id: true,
        programId: true,
        courses: { select: { course: { select: { name: true } } } },
      },
    }),
  ]);
  if (!institution) throw new Error("La USB Cali (id 685) no está disponible.");
  if (!operator) throw new Error("No existe un usuario SUPERADMIN para registrar el inventario.");
  if (!publishedMaps.length) throw new Error("No hay mallas publicadas para justificar el inventario.");

  const courseNames = [
    ...new Set(
      publishedMaps.flatMap((map) => map.courses.map(({ course }) => course.name)),
    ),
  ];
  const evidence = courseSignals(courseNames);

  const created = await prisma.$transaction(async (tx) => {
    const resourcesBefore = await tx.planeaIAResourceItem.count({ where: { institutionId } });
    const spacesBefore = await tx.planeaIASpace.count({ where: { institutionId } });
    await tx.planeaIAResourceItem.deleteMany({ where: { institutionId } });
    await tx.planeaIASpace.deleteMany({ where: { institutionId } });
    await tx.$executeRawUnsafe(`
      SELECT setval(
        pg_get_serial_sequence('"planeaia_resource_items"', 'Id'),
        COALESCE((SELECT MAX("Id") FROM "planeaia_resource_items"), 1),
        (SELECT COUNT(*) > 0 FROM "planeaia_resource_items")
      )
    `);
    await tx.$executeRawUnsafe(`
      SELECT setval(
        pg_get_serial_sequence('"planeaia_spaces"', 'Id'),
        COALESCE((SELECT MAX("Id") FROM "planeaia_spaces"), 1),
        (SELECT COUNT(*) > 0 FROM "planeaia_spaces")
      )
    `);

    const createdSpaces = await tx.planeaIASpace.createMany({
      data: spaces.map((space) => ({
        institutionId,
        code: space.code,
        name: space.name,
        type: space.type,
        capacity: space.capacity,
        locationLabel: space.locationLabel,
        metadata: {
          source: "USB Cali · inventario base de prueba",
          alignedCourses: space.alignedCourses,
          publishedCurriculumEvidence: evidence,
        },
        createdById: operator.id,
      })),
    });
    const createdResources = await tx.planeaIAResourceItem.createMany({
      data: resources.map((resource) => ({
        institutionId,
        name: resource.name,
        category: resource.category,
        unit: resource.unit,
        quantityAvailable: resource.quantityAvailable,
        availabilityStatus: "AVAILABLE" as const,
        metadata: {
          source: "USB Cali · inventario base de prueba",
          alignedCourses: resource.alignedCourses,
          publishedCurriculumEvidence: evidence,
        },
      })),
    });
    await tx.auditEvent.create({
      data: {
        actorId: operator.id,
        institutionId,
        action: "PLANEAIA_INVENTORY_RESET_AND_SEEDED",
        resourceType: "PlaneaIAInventory",
        resourceId: `bulk-${institutionId}`,
        result: "SUCCESS",
        changes: {
          spacesBefore,
          resourcesBefore,
          spacesCreated: spaces.length,
          resourcesCreated: resources.length,
          publishedMapCount: publishedMaps.length,
          publishedCourseCount: courseNames.length,
          courseEvidence: evidence,
          sequencesReset: ["planeaia_spaces_Id_seq", "planeaia_resource_items_Id_seq"],
        },
      },
    });
    return { createdSpaces: createdSpaces.count, createdResources: createdResources.count, spacesBefore, resourcesBefore };
  });

  const [spaceIds, resourceIds] = await Promise.all([
    prisma.planeaIASpace.findMany({ where: { institutionId }, orderBy: { id: "asc" }, select: { id: true } }),
    prisma.planeaIAResourceItem.findMany({ where: { institutionId }, orderBy: { id: "asc" }, select: { id: true } }),
  ]);
  console.info(JSON.stringify({
    institution: institution.officialName,
    publishedMaps: publishedMaps.length,
    publishedCourses: courseNames.length,
    deleted: { spaces: created.spacesBefore, resources: created.resourcesBefore },
    created: { spaces: created.createdSpaces, resources: created.createdResources },
    firstIds: { space: spaceIds[0]?.id ?? null, resource: resourceIds[0]?.id ?? null },
    lastIds: { space: spaceIds.at(-1)?.id ?? null, resource: resourceIds.at(-1)?.id ?? null },
    courseEvidence: evidence,
  }, null, 2));
} finally {
  await prisma.$disconnect();
}
