// tests/fcfs.test.ts — checks the FCFS engine against the project spec.
// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { computeFCFS, type Process } from "../lib/fcfs.ts";

const P = (n: number, arrival: number, burst: number): Process => ({ pid: `P${n}`, app: "Test", arrival, burst });
const avg = (xs: number[]) => (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2);

test("classic example: correct order, completion, TAT and WT", () => {
  const { results, segments, totalTime } = computeFCFS([P(1, 0, 5), P(2, 1, 3), P(3, 2, 8), P(4, 3, 6)]);
  assert.deepEqual(results.map((r) => r.pid), ["P1", "P2", "P3", "P4"]);
  assert.deepEqual(results.map((r) => r.finish), [5, 8, 16, 22]); // completion times
  assert.deepEqual(results.map((r) => r.turnaround), [5, 7, 14, 19]); // completion - arrival
  assert.deepEqual(results.map((r) => r.waiting), [0, 4, 6, 13]); // turnaround - burst
  assert.equal(totalTime, 22);
  assert.equal(segments.some((s) => s.pid === null), false); // no idle time here
  assert.equal(avg(results.map((r) => r.waiting)), "5.75");
  assert.equal(avg(results.map((r) => r.turnaround)), "11.25");
});

test("tie in arrival time goes to the lower process number", () => {
  const { results } = computeFCFS([P(1, 0, 4), P(2, 0, 2), P(3, 0, 6)]);
  assert.deepEqual(results.map((r) => r.pid), ["P1", "P2", "P3"]);
});

test("idle CPU block is added when no process has arrived", () => {
  const { segments } = computeFCFS([P(1, 0, 2), P(2, 6, 3), P(3, 14, 2)]);
  assert.deepEqual(segments, [
    { pid: "P1", start: 0, end: 2 },
    { pid: null, start: 2, end: 6 }, // idle
    { pid: "P2", start: 6, end: 9 },
    { pid: null, start: 9, end: 14 }, // idle
    { pid: "P3", start: 14, end: 16 },
  ]);
});

test("first process arriving later than 0 starts with an idle block", () => {
  const { segments, results } = computeFCFS([P(1, 3, 2)]);
  assert.deepEqual(segments[0], { pid: null, start: 0, end: 3 });
  assert.equal(results[0].waiting, 0);
});

test("single process and the 10-process maximum both work", () => {
  assert.equal(computeFCFS([P(1, 0, 1)]).totalTime, 1);
  const ten = Array.from({ length: 10 }, (_, i) => P(i + 1, i, 1));
  assert.equal(computeFCFS(ten).results.length, 10);
});

test("averages are rounded to 2 decimal places", () => {
  // WT = 0, 2, 3 -> average 1.666... -> "1.67"
  const { results } = computeFCFS([P(1, 0, 3), P(2, 1, 2), P(3, 2, 1)]);
  assert.equal(avg(results.map((r) => r.waiting)), "1.67");
});
