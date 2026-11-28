import assert from "node:assert/strict";
import { validateInvite } from "./validate.ts";

Deno.test("accepts a valid new account and normalises it", () => {
  assert.deepEqual(
    validateInvite({ email: " Somchai@Example.com ", full_name: " Somchai ", role: "staff", password: "abcd1234" }),
    { email: "somchai@example.com", full_name: "Somchai", role: "staff", password: "abcd1234" },
  );
});

Deno.test("rejects missing or bad fields", () => {
  assert.equal(validateInvite(null), null);
  assert.equal(validateInvite({ full_name: "A", role: "staff", password: "abcd1234" }), null);
  assert.equal(validateInvite({ email: "not-an-email", full_name: "A", role: "staff", password: "abcd1234" }), null);
  assert.equal(validateInvite({ email: "a@example.com", full_name: "  ", role: "staff", password: "abcd1234" }), null);
  assert.equal(validateInvite({ email: "a@example.com", full_name: "A", role: "admin", password: "abcd1234" }), null);
});

Deno.test("needs a starting password of at least 8 characters", () => {
  assert.equal(validateInvite({ email: "a@example.com", full_name: "A", role: "staff" }), null);
  assert.equal(validateInvite({ email: "a@example.com", full_name: "A", role: "staff", password: "short" }), null);
});
