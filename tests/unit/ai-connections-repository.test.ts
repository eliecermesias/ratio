import assert from "node:assert/strict";
import test from "node:test";
import {
  OwnedResourceNotFoundError,
  UserAiConnectionRepository,
} from "../../src/lib/ai/connections-repository.ts";

function fakeDatabase(ownerId = 1) {
  type QueryArgs = { where: { userId: number; id?: number }; select?: { userId?: boolean } };
  const publicRecord = {
    id: 10,
    status: "AVAILABLE",
    authMethod: "API_KEY",
    remoteAccountLabel: "Cuenta personal",
    expiresAt: null,
    providerDefinition: {
      kind: "OPENAI",
      displayName: "ChatGPT / OpenAI",
      enabled: true,
    },
  };
  return {
    userAiConnection: {
      async findMany(args: QueryArgs) {
        return args.where.userId === ownerId ? [publicRecord] : [];
      },
      async findFirst(args: QueryArgs) {
        if (args.where.userId !== ownerId || args.where.id !== publicRecord.id) {
          return null;
        }
        if (args.select?.userId) {
          return {
            id: publicRecord.id,
            userId: ownerId,
            providerDefinition: { kind: "OPENAI" },
            capabilities: { models: ["model-fixture"] },
            secret: {
              id: 20,
              ciphertext: new Uint8Array([1]),
              iv: new Uint8Array([2]),
              authTag: new Uint8Array([3]),
              keyVersion: "v1",
              purpose: "ai:openai",
            },
          };
        }
        return publicRecord;
      },
      async updateMany(args: QueryArgs) {
        return {
          count:
            args.where.userId === ownerId && args.where.id === publicRecord.id
              ? 1
              : 0,
        };
      },
    },
  };
}

test("lista y lee solo conexiones del usuario autenticado", async () => {
  const repository = new UserAiConnectionRepository(fakeDatabase());
  assert.equal((await repository.listOwned(1)).length, 1);
  assert.equal((await repository.listOwned(2)).length, 0);
  await assert.rejects(
    repository.getOwned(2, 10),
    OwnedResourceNotFoundError,
  );
});

test("rechaza mutación de una conexión ajena sin revelar su existencia", async () => {
  const repository = new UserAiConnectionRepository(fakeDatabase());
  await assert.rejects(
    repository.updateStatusOwned(2, 10, "REVOKED"),
    OwnedResourceNotFoundError,
  );
});

test("rechaza usar material cifrado de una conexión ajena", async () => {
  const repository = new UserAiConnectionRepository(fakeDatabase());
  const own = await repository.getExecutionMaterial(1, 10);
  assert.equal(own.userId, 1);
  await assert.rejects(
    repository.getExecutionMaterial(2, 10),
    OwnedResourceNotFoundError,
  );
});

test("la lectura pública no incluye referencias ni material secreto", async () => {
  const repository = new UserAiConnectionRepository(fakeDatabase());
  const connection = await repository.getOwned(1, 10);
  assert.doesNotMatch(JSON.stringify(connection), /secret|ciphertext|authTag/);
});
