import assert from "node:assert/strict";
import test from "node:test";
import { identityAccountForStorage } from "../../src/lib/auth/identity-account.ts";

test("la cuenta de identidad persiste solo proveedor y sujeto, sin tokens OAuth", () => {
  const safeAccount = identityAccountForStorage({
    type: "oauth",
    provider: "google",
    providerAccountId: "google-subject",
    userId: "user-1",
    access_token: "private-access-token",
    refresh_token: "private-refresh-token",
    id_token: "private-id-token",
    scope: "openid email profile",
    expires_at: 123,
  });
  assert.deepEqual(safeAccount, {
    type: "oauth",
    provider: "google",
    providerAccountId: "google-subject",
    userId: "user-1",
  });
  assert.equal(JSON.stringify(safeAccount).includes("private-"), false);
});
