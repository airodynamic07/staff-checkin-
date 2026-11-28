import assert from "node:assert/strict";
import { buildMessage } from "./message.ts";

const base = {
  name: "สมชาย",
  project: "ไซต์สุขุมวิท 21",
  task: "ปูกระเบื้อง",
  workDone: null,
  checkInAt: "2026-11-28T01:05:00Z",
  checkOutAt: null,
  warnings: [],
};

Deno.test("check-in message in Thai with Bangkok time", () => {
  const m = buildMessage({ ...base, event: "in" }, "th");
  assert.equal(m.title, "🟢 สมชาย เข้างาน");
  assert.equal(m.body, "ไซต์สุขุมวิท 21 · 08:05\nงาน: ปูกระเบื้อง");
});

Deno.test("check-out message with duration, work done and warnings", () => {
  const m = buildMessage(
    { ...base, event: "out", checkOutAt: "2026-11-28T05:00:00Z", workDone: "เสร็จ 2 ห้อง", warnings: ["ห่างจากหน้างาน 1.2 กม."] },
    "th",
  );
  assert.equal(m.title, "🔴 สมชาย ออกงาน");
  assert.equal(m.body, "ไซต์สุขุมวิท 21 · 12:00 (3 ชม. 55 นาที)\nทำ: เสร็จ 2 ห้อง\n⚠ ห่างจากหน้างาน 1.2 กม.");
});

Deno.test("English", () => {
  const m = buildMessage({ ...base, event: "out", checkOutAt: "2026-11-28T05:00:00Z" }, "en");
  assert.equal(m.title, "🔴 สมชาย checked out");
  assert.equal(m.body, "ไซต์สุขุมวิท 21 · 12:00 (3h 55m)");
});
