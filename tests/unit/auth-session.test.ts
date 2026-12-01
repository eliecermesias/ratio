import assert from "node:assert/strict";
import test from "node:test";
import type { Session } from "next-auth";
import type { JWT } from "next-auth/jwt";
import { addUserIdToSession } from "../../src/lib/auth/session.ts";
import {
  bindSessionTokenToBuild,
  SESSION_IDLE_TIMEOUT_SECONDS,
} from "../../src/lib/auth/session-policy.ts";

test("expone en la sesión el id del usuario del token JWT", () => {
  const session = { user: { name: "Docente", email: "docente@example.com" }, expires: "2099-01-01" } as Session;
  const token = { sub: "user-123" } as JWT;

  assert.equal(addUserIdToSession(session, token).user.id, "user-123");
});

test("limita la sesión a treinta minutos de inactividad", () => {
  assert.equal(SESSION_IDLE_TIMEOUT_SECONDS, 30 * 60);
});

test("vincula un token nuevo al build actual", () => {
  const token = bindSessionTokenToBuild(
    { sub: "user-123" } as JWT,
    true,
    "build-nuevo",
  );

  assert.equal(token?.sessionBuildId, "build-nuevo");
});

test("rechaza tokens de un build anterior o sin identificador", () => {
  const previousToken = {
    sub: "user-123",
    sessionBuildId: "build-anterior",
  } as JWT;

  assert.equal(
    bindSessionTokenToBuild(previousToken, false, "build-nuevo"),
    null,
  );
  assert.equal(
    bindSessionTokenToBuild(previousToken, false, undefined),
    null,
  );
});
