import assert from "node:assert/strict";import test from "node:test";import {scheduledPeriod} from "../../src/lib/catalog/schedule.ts";
const schedule={enabled:true,januaryDay:10,julyDay:5};
test("abre una corrida automática una vez inicia enero o julio en la zona configurada",()=>{assert.equal(scheduledPeriod(new Date("2026-01-10T16:00:00Z"),schedule),"2026-01");assert.equal(scheduledPeriod(new Date("2026-07-05T16:00:00Z"),schedule),"2026-07");assert.equal(scheduledPeriod(new Date("2026-01-09T16:00:00Z"),schedule),undefined);});
test("honra pausa y define el periodo con el calendario local",()=>{assert.equal(scheduledPeriod(new Date("2026-01-11T02:00:00Z"),{...schedule,enabled:false}),undefined);assert.equal(scheduledPeriod(new Date("2025-12-31T23:00:00Z"),schedule),undefined);});
