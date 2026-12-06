import { test } from "node:test";
import assert from "node:assert/strict";
import {
  computeJourney,
  localDateKey,
  scheduledDate,
  unlockAt,
  isPlayable,
  type ProgressStatus,
} from "../src/lib/game/schedule.ts";

// Times are written in Vietnam time (+07:00) to keep the tests readable.
const at = (local: string) => new Date(`${local}+07:00`);

test("calendar: Day 01 is 05/12, Day 20 is 24/12, both open at 22:00 ICT", () => {
  assert.equal(scheduledDate(1), "2026-12-05");
  assert.equal(scheduledDate(2), "2026-12-06");
  assert.equal(scheduledDate(20), "2026-12-24");
  assert.equal(unlockAt(1).toISOString(), "2026-12-05T15:00:00.000Z");
  assert.equal(unlockAt(20).toISOString(), "2026-12-24T15:00:00.000Z");
});

test("timezone: the local date flips at midnight ICT, not UTC", () => {
  assert.equal(localDateKey(at("2026-12-06T23:30:00")), "2026-12-06");
  assert.equal(localDateKey(at("2026-12-07T00:10:00")), "2026-12-07");
  // 17:30 UTC on the 6th is already the 7th in Vietnam
  assert.equal(localDateKey(new Date("2026-12-06T17:30:00Z")), "2026-12-07");
});

test("launch day 06/12 before 22:00: Day 01 is catch-up, Day 02 waits for 22:00", () => {
  const j = computeJourney(at("2026-12-06T19:00:00"), {});
  assert.equal(j.phase, "active");
  assert.equal(j.todayDay, 2);
  assert.equal(j.todayOpen, false);
  assert.deepEqual(j.catchUp, ["day-01"]);
  assert.equal(j.primary, "day-01");
  assert.equal(j.upNext, "day-02");
  assert.equal(j.headlineDay, 2);
  assert.equal(j.counts.catchUp, 1);
  assert.equal(j.counts.pending, 0);
  assert.equal(j.counts.locked, 19);
  assert.equal(j.nextActivation, "2026-12-06T15:00:00.000Z");
  assert.equal(j.daysRemaining, 18);
});

test("launch day 06/12 after 22:00: catch-up first, then Day 02", () => {
  const j = computeJourney(at("2026-12-06T22:00:00"), {});
  assert.equal(j.todayOpen, true);
  assert.equal(j.primary, "day-01");
  assert.equal(j.upNext, "day-02");
  assert.equal(j.counts.pending, 1);
  assert.equal(isPlayable(2, at("2026-12-06T21:59:59")), false);
  assert.equal(isPlayable(2, at("2026-12-06T22:00:00")), true);
});

test("finishing the catch-up promotes today's mission", () => {
  const j = computeJourney(at("2026-12-06T22:30:00"), { "day-01": "completed" });
  assert.deepEqual(j.catchUp, []);
  assert.equal(j.primary, "day-02");
  assert.equal(j.counts.completed, 1);
});

test("missed days stay pending and become catch-up, oldest first; nothing is auto-completed", () => {
  const statuses: Record<string, ProgressStatus> = { "day-01": "completed", "day-03": "in_progress" };
  const j = computeJourney(at("2026-12-10T22:15:00"), statuses);
  assert.deepEqual(j.catchUp, ["day-02", "day-03", "day-04", "day-05"]);
  assert.equal(j.primary, "day-02");
  assert.equal(j.upNext, "day-06");
  assert.equal(j.counts.completed, 1);
  const d3 = j.missions.find((m) => m.id === "day-03")!;
  assert.equal(d3.status, "in_progress");
});

test("skipped missions are not catch-up", () => {
  const j = computeJourney(at("2026-12-08T10:00:00"), { "day-01": "skipped", "day-02": "completed" });
  assert.deepEqual(j.catchUp, ["day-03"]);
  assert.equal(j.counts.skipped, 1);
});

test("24/12: Day 20 leads regardless of backlog, recap is visible, end date never moves", () => {
  const before22 = computeJourney(at("2026-12-24T09:00:00"), {});
  assert.equal(before22.phase, "finale");
  assert.equal(before22.finaleVisible, true);
  assert.equal(before22.todayDay, 20);
  assert.equal(before22.daysRemaining, 0);
  assert.equal(before22.counts.catchUp, 19);

  const after22 = computeJourney(at("2026-12-24T22:01:00"), {});
  assert.equal(after22.primary, "day-20");
  assert.equal(after22.upNext, "day-01");
  assert.equal(after22.nextActivation, null);
});

test("after the journey ends nothing is locked and recap stays", () => {
  const j = computeJourney(at("2026-12-26T12:00:00"), {});
  assert.equal(j.phase, "ended");
  assert.equal(j.headlineDay, 20);
  assert.equal(j.counts.locked, 0);
  assert.equal(j.finaleVisible, true);
});

test("before the start nothing is open", () => {
  const j = computeJourney(at("2026-12-01T12:00:00"), {});
  assert.equal(j.phase, "before");
  assert.equal(j.primary, null);
  assert.equal(j.counts.locked, 20);
});
