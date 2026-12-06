import { test } from "node:test";
import assert from "node:assert/strict";
import { MISSIONS } from "../src/lib/game/missions.ts";
import { cleanCheckin, cleanResponse, hasContent } from "../src/lib/game/validation.ts";

const day1 = MISSIONS[0];
const day9 = MISSIONS[8];

test("there are exactly 20 missions in the official order", () => {
  assert.equal(MISSIONS.length, 20);
  assert.deepEqual(MISSIONS.map((m) => m.day), Array.from({ length: 20 }, (_, i) => i + 1));
  assert.equal(MISSIONS[0].title, "Nếu hôm nay là một màu sắc?");
  assert.equal(MISSIONS[19].title, "Một lời cảm ơn");
  assert.deepEqual(day9.choices?.map((c) => c.label), [
    "Lắng nghe", "Một cái ôm", "Ở cạnh em", "Cho em không gian riêng", "Cùng đi đâu đó", "Một cách khác",
  ]);
});

test("answers: choices must belong to the mission and respect the limit", () => {
  assert.equal(cleanResponse(day1, { choices: ["nang-som"] }).ok, true);
  assert.equal(cleanResponse(day1, { choices: ["nang-som", "la-non"] }).ok, false);
  assert.equal(cleanResponse(day1, { choices: ["lang-nghe"] }).ok, false);
  assert.equal(cleanResponse(day9, { choices: ["lang-nghe", "mot-cai-om"] }).ok, true);
  assert.equal(cleanResponse(MISSIONS[1], { color: "#ffffff" }).ok, false);
});

test("answers: unsafe links and non-emoji are refused; empty answers can't complete", () => {
  assert.equal(cleanResponse(day1, { musicUrl: "javascript:alert(1)" }).ok, false);
  assert.equal(cleanResponse(day1, { emoji: ["<b>"] }).ok, false);
  const empty = cleanResponse(day1, { text: "   " });
  assert.ok(empty.ok && !hasContent(empty.value));
  const emojiOnly = cleanResponse(day1, { emoji: ["🌿"] });
  assert.ok(emojiOnly.ok && hasContent(emojiOnly.value));
});

test("check-ins: 1–2 labels, scores 1–5, short optional note", () => {
  assert.equal(cleanCheckin({ moodLabels: ["vui"], moodScore: 4, energyScore: 2 }).ok, true);
  assert.equal(cleanCheckin({ moodLabels: ["vui", "buon", "co-don"], moodScore: 4, energyScore: 2 }).ok, false);
  assert.equal(cleanCheckin({ moodLabels: [], moodScore: 4, energyScore: 2 }).ok, false);
  assert.equal(cleanCheckin({ moodLabels: ["vui"], moodScore: 0, energyScore: 2 }).ok, false);
  assert.equal(cleanCheckin({ moodLabels: ["vui"], moodScore: 3, energyScore: 6 }).ok, false);
  assert.equal(cleanCheckin({ moodLabels: ["vui"], moodScore: 3, energyScore: 3, note: "x".repeat(281) }).ok, false);
  const ok = cleanCheckin({ moodLabels: ["vui"], moodScore: "3", energyScore: 3, note: "" });
  assert.ok(ok.ok && ok.value.optional_note === null);
});
