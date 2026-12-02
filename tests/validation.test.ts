// tests/validation.test.ts — every rejection rule from the spec has a test.
// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isValidProcessInput,
  validateArrival,
  validateBurst,
  validatePriority,
  validateProcessCount,
} from "../lib/validation.ts";

const error = (r: { ok: boolean; error?: string }) => (r.ok ? null : r.error);

test("valid inputs are accepted (and spaces are trimmed)", () => {
  assert.deepEqual(validateArrival("0"), { ok: true, value: 0 });
  assert.deepEqual(validateBurst(" 7 "), { ok: true, value: 7 });
  assert.deepEqual(validatePriority("1"), { ok: true, value: 1 });
  assert.deepEqual(validateProcessCount("10"), { ok: true, value: 10 });
});

test("empty input is rejected", () => {
  assert.equal(error(validateArrival("")), "Arrival time is required.");
  assert.equal(error(validateBurst("   ")), "Burst time is required.");
});

test("non-numeric input is rejected", () => {
  for (const bad of ["abc", "5a", "1e3", "--2", "0x10", "5 5"]) {
    assert.equal(error(validateBurst(bad)), "Burst time must be a number.", bad);
  }
});

test("decimals are rejected (whole numbers only)", () => {
  assert.equal(error(validateArrival("2.5")), "Arrival time must be a whole number.");
});

test("negative values are rejected", () => {
  assert.equal(error(validateArrival("-1")), "Arrival time cannot be negative.");
  assert.equal(error(validateBurst("-3")), "Burst time cannot be negative.");
});

test("zero burst time and zero priority are rejected", () => {
  assert.equal(error(validateBurst("0")), "Burst time cannot be 0 (minimum is 1).");
  assert.equal(error(validatePriority("0")), "Priority cannot be 0 (minimum is 1).");
});

test("number of processes must be 1 to 10", () => {
  assert.equal(error(validateProcessCount("0")), "Number of processes cannot be 0 (minimum is 1).");
  assert.equal(error(validateProcessCount("11")), "Number of processes must be at most 10.");
});

test("safety net blocks bad parsed numbers", () => {
  assert.equal(isValidProcessInput(0, 1), true);
  assert.equal(isValidProcessInput(-1, 1), false);
  assert.equal(isValidProcessInput(0, 0), false);
  assert.equal(isValidProcessInput(1.5, 2), false);
  assert.equal(isValidProcessInput(0, 2, 0), false);
  assert.equal(isValidProcessInput(Number.NaN, 2), false);
});
