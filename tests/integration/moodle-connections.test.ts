import "dotenv/config";
import assert from "node:assert/strict";
import test from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client.ts";
import { saveMoodleCredential, revokeMoodleConnection, syncMoodleCourses, linkMoodleCourse, recordMoodleFailure, MoodleAccessError } from "../../src/lib/moodle/service.ts";
import { secretStoreFromEnvironment } from "../../src/lib/security/secret-store.ts";

const connectionString = process.env.DATABASE_URL;
const prisma = connectionString ? new PrismaClient({ adapter: new PrismaPg({ connectionString }) }) : undefined;

test("Moodle cifra credenciales, aísla la pertenencia y revoca sin filtrar secretos", { skip: !prisma }, async (t) => {
  const db = prisma!;
  const suffix = Date.now();
  const user = await db.user.create({ data: { email: `moodle-user-${suffix}@example.test` } });
  const stranger = await db.user.create({ data: { email: `moodle-stranger-${suffix}@example.test` } });
  const institution = await db.institution.create({ data: {
    sniesCode: `M${suffix}`.slice(0, 20), officialName: `IES Moodle ${suffix}`, normalizedName: `ies moodle ${suffix}`,
    campusType: "PRINCIPAL", sector: "PRIVADO", academicCharacter: "UNIVERSIDAD", legalNature: "TEST",
    officialStatus: "ACTIVE", departmentName: "Prueba", municipalityName: "Prueba", sourceKind: "MANUAL_VERIFIED",
  } });
  const instance = await db.moodleInstance.create({ data: { institutionId: institution.id, name: "Pruebas", canonicalUrl: `https://moodle-${suffix}.example.org`, status: "ENABLED", authMode: "WEB_SERVICE", academicScope: "UNDERGRADUATE" } });
  await db.userInstitution.create({ data: { userId: user.id, institutionId: institution.id } });
  const oldKeyring = process.env.RATIO_SECRET_KEYRING;
  const oldVersion = process.env.RATIO_SECRET_ACTIVE_VERSION;
  process.env.RATIO_SECRET_ACTIVE_VERSION = "moodle-test";
  process.env.RATIO_SECRET_KEYRING = JSON.stringify({ "moodle-test": Buffer.alloc(32, 19).toString("base64") });
  t.after(async () => {
    await db.auditEvent.deleteMany({ where: { actorId: { in: [user.id, stranger.id] } } });
    await db.moodleCourseProgramLink.deleteMany({ where: { linkedById: { in: [user.id, stranger.id] } } });
    await db.academicProgramCatalogEntry.deleteMany({ where: { institutionId: institution.id } });
    await db.user.deleteMany({ where: { id: { in: [user.id, stranger.id] } } });
    await db.institution.delete({ where: { id: institution.id } });
    if (oldKeyring === undefined) delete process.env.RATIO_SECRET_KEYRING; else process.env.RATIO_SECRET_KEYRING = oldKeyring;
    if (oldVersion === undefined) delete process.env.RATIO_SECRET_ACTIVE_VERSION; else process.env.RATIO_SECRET_ACTIVE_VERSION = oldVersion;
    await db.$disconnect();
  });

  const token = `moodle-secret-${suffix}-never-return`;
  const publicConnection = await saveMoodleCredential(user.id, institution.id, instance.id, token, { remoteUserId: "42", displayLabel: "Usuario de prueba" });
  assert.equal(publicConnection.status, "CONNECTED");
  assert.equal(JSON.stringify(publicConnection).includes(token), false);
  const secret = await db.secretEnvelope.findFirstOrThrow({ where: { ownerId: user.id, purpose: `moodle:${instance.id}` } });
  assert.notEqual(Buffer.from(secret.ciphertext).toString("utf8"), token);
  assert.equal(secretStoreFromEnvironment().decrypt(secret, { ownerId: String(user.id), purpose: `moodle:${instance.id}` }), token);
  await assert.rejects(() => saveMoodleCredential(stranger.id, institution.id, instance.id, token, { remoteUserId: "42" }), MoodleAccessError);
  const adapter = { authMode: "WEB_SERVICE" as const, capabilities: new Set(["listCourses" as const]), siteInfo: async () => ({ userId: "42" }), listCourses: async () => [{ id: "c-100", name: "Curso de prueba", shortName: "PR-100", visible: true }] };
  await syncMoodleCourses(user.id, publicConnection.id, adapter);
  await syncMoodleCourses(user.id, publicConnection.id, adapter);
  assert.equal(await db.moodleCourse.count({ where: { connectionId: publicConnection.id } }), 1);
  assert.ok((await db.moodleUserConnection.findUniqueOrThrow({ where: { id: publicConnection.id } })).lastSyncAt);
  const program = await db.academicProgramCatalogEntry.create({ data: { institutionId: institution.id, sniesCode: `P${suffix}`.slice(0, 12), officialName: "Programa de prueba", normalizedName: "programa de prueba", officialStatus: "ACTIVE", academicLevel: "PREGRADO", educationLevel: "UNIVERSITARIO", modality: "PRESENCIAL", sourceKind: "MANUAL_VERIFIED" } });
  const course = await db.moodleCourse.findFirstOrThrow({ where: { connectionId: publicConnection.id } });
  await linkMoodleCourse(user.id, publicConnection.id, course.id, program.id);
  assert.equal(await db.moodleCourseProgramLink.count({ where: { courseId: course.id, programId: program.id } }), 1);
  const postgraduate = await db.academicProgramCatalogEntry.create({ data: { institutionId: institution.id, sniesCode: `Q${suffix}`.slice(0, 12), officialName: "Maestría de prueba", normalizedName: "maestria de prueba", officialStatus: "ACTIVE", academicLevel: "POSGRADO", educationLevel: "MAESTRIA", modality: "PRESENCIAL", sourceKind: "MANUAL_VERIFIED" } });
  await assert.rejects(() => linkMoodleCourse(user.id, publicConnection.id, course.id, postgraduate.id), (error: unknown) => error instanceof MoodleAccessError && error.code === "INCOMPATIBLE_SCOPE");
  await recordMoodleFailure(user.id, institution.id, "LINK", "INCOMPATIBLE_SCOPE");
  await assert.rejects(() => linkMoodleCourse(stranger.id, publicConnection.id, course.id, program.id), MoodleAccessError);

  const postgraduateInstance = await db.moodleInstance.create({ data: { institutionId: institution.id, name: "Posgrado", canonicalUrl: `https://postgrado-${suffix}.example.org`, status: "ENABLED", authMode: "WEB_SERVICE", academicScope: "POSTGRADUATE" } });
  const sharedInstance = await db.moodleInstance.create({ data: { institutionId: institution.id, name: "Compartida", canonicalUrl: `https://compartida-${suffix}.example.org`, status: "ENABLED", authMode: "WEB_SERVICE", academicScope: "SHARED" } });
  const postgraduateConnection = await saveMoodleCredential(user.id, institution.id, postgraduateInstance.id, `${token}-postgrado`, { remoteUserId: "42" });
  const sharedConnection = await saveMoodleCredential(user.id, institution.id, sharedInstance.id, `${token}-compartida`, { remoteUserId: "42" });
  const postgraduateAdapter = { authMode: "WEB_SERVICE" as const, capabilities: new Set(["listCourses" as const]), siteInfo: async () => ({ userId: "42" }), listCourses: async () => [{ id: "p-200", name: "Curso de maestría", visible: true }] };
  const sharedAdapter = { authMode: "WEB_SERVICE" as const, capabilities: new Set(["listCourses" as const]), siteInfo: async () => ({ userId: "42" }), listCourses: async () => [{ id: "s-300", name: "Curso compartido pregrado", visible: true }, { id: "s-301", name: "Curso compartido posgrado", visible: true }] };
  await syncMoodleCourses(user.id, postgraduateConnection.id, postgraduateAdapter);
  await syncMoodleCourses(user.id, sharedConnection.id, sharedAdapter);
  const postgraduateCourse = await db.moodleCourse.findFirstOrThrow({ where: { connectionId: postgraduateConnection.id } });
  await linkMoodleCourse(user.id, postgraduateConnection.id, postgraduateCourse.id, postgraduate.id);
  const sharedCourses = await db.moodleCourse.findMany({ where: { connectionId: sharedConnection.id }, orderBy: { remoteId: "asc" } });
  await linkMoodleCourse(user.id, sharedConnection.id, sharedCourses[0]!.id, program.id);
  await linkMoodleCourse(user.id, sharedConnection.id, sharedCourses[1]!.id, postgraduate.id);
  assert.equal(await db.moodleCourseProgramLink.count({ where: { course: { connectionId: sharedConnection.id } } }), 2);

  await revokeMoodleConnection(user.id, publicConnection.id);
  await revokeMoodleConnection(user.id, postgraduateConnection.id);
  await revokeMoodleConnection(user.id, sharedConnection.id);
  for (const instanceId of [instance.id, postgraduateInstance.id, sharedInstance.id]) assert.equal(await db.secretEnvelope.count({ where: { ownerId: user.id, purpose: `moodle:${instanceId}` } }), 0);
  const audits = await db.auditEvent.findMany({ where: { actorId: user.id, action: { startsWith: "MOODLE_" } }, select: { action: true, changes: true } });
  assert.equal(JSON.stringify(audits).includes(token), false);
  assert.ok(audits.some(({ action }) => action === "MOODLE_LINK_FAILED"));
});
