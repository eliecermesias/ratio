import "dotenv/config";
import assert from "node:assert/strict";
import test from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client.ts";
import { AiProviderKind } from "../../src/generated/prisma/enums.ts";
import { connectPersonalApiKey, revokePersonalAiConnection } from "../../src/lib/ai/api-key-connections.ts";
import { UserAiConnectionRepository } from "../../src/lib/ai/connections-repository.ts";
import { OwnedResourceNotFoundError } from "../../src/lib/ai/connections-repository.ts";
import { secretStoreFromEnvironment } from "../../src/lib/security/secret-store.ts";
import { AiSelectionError, updateAiSelection } from "../../src/lib/ai/selection.ts";
import { AiExecutionError, executePersonalAiRequest } from "../../src/lib/ai/execute.ts";

const connectionString = process.env.DATABASE_URL;
const prisma = connectionString ? new PrismaClient({ adapter: new PrismaPg({ connectionString }) }) : undefined;

test("conecta claves API cifradas por usuario y revoca limpiando selecciones", { skip: !prisma }, async (t) => {
  const db = prisma!;
  const suffix = Date.now();
  const [alice, bob] = await Promise.all([
    db.user.create({ data: { email: `ai-alice-${suffix}@example.test` } }),
    db.user.create({ data: { email: `ai-bob-${suffix}@example.test` } }),
  ]);
  const definitionsBefore = await db.aiProviderDefinition.findMany({ where: { kind: { in: [AiProviderKind.OPENAI, AiProviderKind.GOOGLE_GEMINI] } }, select: { id: true, enabled: true, capabilities: true } });
  const previous = definitionsBefore.map(({ id, enabled, capabilities }) => ({ id, enabled, capabilities }));
  await Promise.all([
    db.aiProviderDefinition.update({ where: { kind: AiProviderKind.OPENAI }, data: { enabled: true, capabilities: { implemented: true, textGeneration: true } } }),
    db.aiProviderDefinition.update({ where: { kind: AiProviderKind.GOOGLE_GEMINI }, data: { enabled: true, capabilities: { implemented: true, textGeneration: true } } }),
  ]);
  const oldKeyring = process.env.RATIO_SECRET_KEYRING;
  const oldVersion = process.env.RATIO_SECRET_ACTIVE_VERSION;
  const oldOllamaEnabled = process.env.OLLAMA_ENABLED;
  const oldOllamaBaseUrl = process.env.OLLAMA_BASE_URL;
  const oldOllamaModel = process.env.OLLAMA_MODEL;
  process.env.RATIO_SECRET_ACTIVE_VERSION = "integration";
  process.env.RATIO_SECRET_KEYRING = JSON.stringify({ integration: Buffer.alloc(32, 7).toString("base64") });
  const fixtureFetch: typeof fetch = async () => new Response(JSON.stringify({ data: [{ id: "model-fixture" }] }), { status: 200, headers: { "Content-Type": "application/json" } });
  const cleanup = { institutionId: undefined as number | undefined };
  t.after(async () => {
    await db.auditEvent.deleteMany({ where: { actorId: { in: [alice.id, bob.id] } } });
    await db.user.deleteMany({ where: { id: { in: [alice.id, bob.id] } } });
    if (cleanup.institutionId) await db.institution.deleteMany({ where: { id: cleanup.institutionId } });
    for (const item of previous) await db.aiProviderDefinition.update({ where: { id: item.id }, data: { enabled: item.enabled, capabilities: item.capabilities as never } });
    if (oldKeyring === undefined) delete process.env.RATIO_SECRET_KEYRING; else process.env.RATIO_SECRET_KEYRING = oldKeyring;
    if (oldVersion === undefined) delete process.env.RATIO_SECRET_ACTIVE_VERSION; else process.env.RATIO_SECRET_ACTIVE_VERSION = oldVersion;
    if (oldOllamaEnabled === undefined) delete process.env.OLLAMA_ENABLED; else process.env.OLLAMA_ENABLED = oldOllamaEnabled;
    if (oldOllamaBaseUrl === undefined) delete process.env.OLLAMA_BASE_URL; else process.env.OLLAMA_BASE_URL = oldOllamaBaseUrl;
    if (oldOllamaModel === undefined) delete process.env.OLLAMA_MODEL; else process.env.OLLAMA_MODEL = oldOllamaModel;
    await db.$disconnect();
  });

  process.env.OLLAMA_ENABLED = "true";
  process.env.OLLAMA_BASE_URL = "http://ollama.test:11434";
  process.env.OLLAMA_MODEL = "qwen3:4b";
  const localCompletion = await executePersonalAiRequest(db, {
    userId: alice.id,
    prompt: "prepara una sesión local",
    fetcher: async (url, init) => {
      assert.equal(String(url), "http://ollama.test:11434/api/chat");
      const request = JSON.parse(String(init?.body)) as { model: string; stream: boolean };
      assert.deepEqual(request, { model: "qwen3:4b", messages: [{ role: "user", content: "prepara una sesión local" }], stream: false, think: false, options: { temperature: 0.5, num_predict: 768 } });
      return new Response(JSON.stringify({ message: { content: "respuesta Ollama" } }), { status: 200 });
    },
  });
  assert.deepEqual(localCompletion, { response: "respuesta Ollama", kind: AiProviderKind.OLLAMA_LOCAL, usedFallback: true });

  const apiKeyA = "sk-secret-alice-never-return";
  const apiKeyB = "sk-secret-bob-never-return";
  await connectPersonalApiKey(db, { userId: alice.id, kind: AiProviderKind.OPENAI, apiKey: apiKeyA, fetcher: fixtureFetch });
  await connectPersonalApiKey(db, { userId: alice.id, kind: AiProviderKind.GOOGLE_GEMINI, apiKey: "gemini-secret-alice-never-return", fetcher: async () => new Response(JSON.stringify({ models: [{ name: "models/gemini-fixture", supportedGenerationMethods: ["generateContent"] }] }), { status: 200 }) });
  await connectPersonalApiKey(db, { userId: bob.id, kind: AiProviderKind.OPENAI, apiKey: apiKeyB, fetcher: fixtureFetch });
  const [aliceConnections, bobConnections] = await Promise.all([
    db.userAiConnection.findMany({ where: { userId: alice.id }, select: { id: true, providerDefinition: { select: { kind: true } } } }),
    db.userAiConnection.findMany({ where: { userId: bob.id }, select: { id: true, providerDefinition: { select: { kind: true } } } }),
  ]);
  const aliceOpenAi = aliceConnections.find((item) => item.providerDefinition.kind === AiProviderKind.OPENAI)!;
  const aliceGemini = aliceConnections.find((item) => item.providerDefinition.kind === AiProviderKind.GOOGLE_GEMINI)!;
  const bobOpenAi = bobConnections[0]!;
  const aliceRepository = new UserAiConnectionRepository(db as never);
  const [publicConnection, secretEnvelope] = await Promise.all([
    aliceRepository.getOwned(alice.id, aliceOpenAi.id),
    db.secretEnvelope.findFirstOrThrow({ where: { ownerId: alice.id, purpose: "ai:OPENAI" } }),
  ]);
  assert.equal(publicConnection.status, "AVAILABLE");
  assert.equal(JSON.stringify(publicConnection).includes(apiKeyA), false);
  assert.equal(secretStoreFromEnvironment().decrypt(secretEnvelope, { ownerId: String(alice.id), purpose: "ai:OPENAI" }), apiKeyA);
  await assert.rejects(() => aliceRepository.getExecutionMaterial(alice.id, bobOpenAi.id), OwnedResourceNotFoundError);

  await updateAiSelection(db, { userId: alice.id, defaultConnectionId: aliceOpenAi.id, fallbackConnectionId: aliceGemini.id });
  await assert.rejects(() => updateAiSelection(db, { userId: alice.id, defaultConnectionId: aliceOpenAi.id, fallbackConnectionId: aliceOpenAi.id }), AiSelectionError);
  await assert.rejects(() => updateAiSelection(db, { userId: alice.id, defaultConnectionId: bobOpenAi.id, fallbackConnectionId: null }), AiSelectionError);
  let geminiCalls = 0;
  const fallbackFetch: typeof fetch = async (url) => {
    if (String(url).includes("api.openai.com")) return new Response(JSON.stringify({ error: { type: "rate_limit_error" } }), { status: 429 });
    geminiCalls += 1;
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "respuesta de respaldo" }] } }] }), { status: 200 });
  };
  const completion = await executePersonalAiRequest(db, { userId: alice.id, prompt: "contenido privado de prueba", fetcher: fallbackFetch });
  assert.equal(completion.usedFallback, true);
  assert.equal(completion.response, "respuesta de respaldo");
  assert.equal(geminiCalls, 1);
  await assert.rejects(() => executePersonalAiRequest(db, { userId: alice.id, prompt: "prueba", fetcher: async (url) => String(url).includes("api.openai.com") ? new Response(JSON.stringify({ error: { code: "content_filter" } }), { status: 400 }) : new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "no debe ocurrir" }] } }] }), { status: 200 }) }), (error) => error instanceof AiExecutionError && error.failureKind === "SAFETY");
  assert.equal(geminiCalls, 1);
  const aiAudits = await db.auditEvent.findMany({ where: { actorId: alice.id, action: { in: ["AI_REQUEST_COMPLETED", "AI_REQUEST_FAILED"] } }, select: { changes: true } });
  assert.equal(JSON.stringify(aiAudits).includes("contenido privado de prueba"), false);
  const institution = await db.institution.create({ data: {
    sniesCode: `AI${suffix}`.slice(0, 20), officialName: `IES de prueba ${suffix}`, normalizedName: `ies de prueba ${suffix}`,
    campusType: "PRINCIPAL", sector: "PRIVADO", academicCharacter: "UNIVERSIDAD", legalNature: "TEST",
    officialStatus: "ACTIVE", departmentName: "Prueba", municipalityName: "Prueba", sourceKind: "MANUAL_VERIFIED",
  } });
  cleanup.institutionId = institution.id;
  await db.userInstitution.create({ data: { userId: alice.id, institutionId: institution.id } });
  await db.userActiveContext.create({ data: { userId: alice.id, activeInstitutionId: institution.id } });
  await assert.rejects(() => executePersonalAiRequest(db, { userId: alice.id, institutionId: 999999, prompt: "no debe salir" }), AiExecutionError);
  let contextualPrompt = "";
  const contextualResult = await executePersonalAiRequest(db, { userId: alice.id, institutionId: institution.id, prompt: "consulta de prueba", fetcher: async (_url, init) => {
    const request = JSON.parse(String(init?.body)) as { input?: string };
    contextualPrompt = request.input ?? "";
    return new Response(JSON.stringify({ output_text: "respuesta contextual" }), { status: 200 });
  } });
  assert.equal(contextualResult.usedFallback, false);
  assert.match(contextualPrompt, new RegExp(institution.officialName));
  assert.match(contextualPrompt, /consulta de prueba/);
  await revokePersonalAiConnection(db, { userId: alice.id, connectionId: aliceOpenAi.id });
  const savedUser = await db.user.findUniqueOrThrow({ where: { id: alice.id } });
  assert.equal(savedUser.defaultAiConnectionId, null);
  assert.equal(savedUser.fallbackAiConnectionId, aliceGemini.id);
  assert.equal(await db.secretEnvelope.count({ where: { ownerId: alice.id, purpose: "ai:OPENAI" } }), 0);
  assert.equal((await aliceRepository.getOwned(alice.id, aliceOpenAi.id)).status, "REVOKED");
});
