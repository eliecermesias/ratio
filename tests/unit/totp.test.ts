import assert from "node:assert/strict";
import test from "node:test";
import { decodeBase32, encodeBase32, generateRecoveryCodes, generateTotpSecret, hashRecoveryCode, totpAt, totpProvisioningUri, verifyTotpCode } from "../../src/lib/auth/totp.ts";

test("codifica TOTP con la semilla de referencia RFC 6238", () => {
  const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
  assert.equal(encodeBase32(decodeBase32(secret)), secret);
  assert.equal(totpAt(secret, 59_000), "287082");
  assert.equal(verifyTotpCode(secret, "287082", 59_000), true);
  assert.equal(verifyTotpCode(secret, "000000", 59_000), false);
});

test("genera secreto, URI y códigos de recuperación distintos", () => {
  const secret = generateTotpSecret();
  assert.match(secret, /^[A-Z2-7]+$/);
  assert.match(totpProvisioningUri({ secret, account: "teacher@example.edu" }), /^otpauth:\/\/totp\//);
  const recovery = generateRecoveryCodes();
  assert.equal(recovery.codes.length, 10);
  assert.equal(new Set(recovery.codes).size, 10);
  assert.equal(recovery.hashes[0], hashRecoveryCode(recovery.codes[0]!));
  assert.notEqual(recovery.hashes[0], recovery.codes[0]);
});
