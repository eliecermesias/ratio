import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma } from "../../src/generated/prisma/client.ts";
import { deleteAcademicData, hasAcademicData, type AcademicModuleHandler } from "../../src/lib/catalog/academic-data-presence.ts";

const transaction = {} as Prisma.TransactionClient;
const scope = { userId: "teacher-1", institutionId: "institution-1", programId: "program-1" };

test("no registered module checkers means the association has no module data yet", async () => {
  assert.equal(await hasAcademicData(transaction, scope, []), false);
});

test("checks receive the teacher and personal institution/program scope", async () => {
  const handler: AcademicModuleHandler = {hasData: async (_tx, received) => {
    assert.deepEqual(received, scope);
    return true;
  },deleteData: async () => 0};
  assert.equal(await hasAcademicData(transaction, scope, [handler]), true);
});

test("module checks stop after finding the teacher's own academic data", async () => {
  let laterCheckCalled = false;
  const handlers: AcademicModuleHandler[] = [
    {hasData:async () => true,deleteData:async () => 0},
    {hasData:async () => { laterCheckCalled = true; return false; },deleteData:async () => 0},
  ];
  assert.equal(await hasAcademicData(transaction, scope, handlers), true);
  assert.equal(laterCheckCalled, false);
});

test("permanent deletion invokes every module handler with the same owner scope", async () => {
  const calls: string[] = [];
  const handlers: AcademicModuleHandler[] = [
    {hasData:async()=>false,deleteData:async(_tx,received)=>{assert.deepEqual(received,scope);calls.push("CurricLI");return 2;}},
    {hasData:async()=>false,deleteData:async(_tx,received)=>{assert.deepEqual(received,scope);calls.push("SylabIA");return 3;}},
  ];
  assert.equal(await deleteAcademicData(transaction,scope,handlers),5);
  assert.deepEqual(calls,["CurricLI","SylabIA"]);
});
