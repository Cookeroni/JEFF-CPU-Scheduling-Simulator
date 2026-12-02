import { test } from "node:test";
import assert from "node:assert/strict";
import { computeSRTF } from "../lib/srtf.ts";
import type { Process } from "../lib/fcfs.ts";

const P = (n: number, arrival: number, burst: number): Process => ({
  pid: `P${n}`,
  app: "Test",
  arrival,
  burst,
});

test("preempts the running process when a newly arrived process has less time remaining", () => {
  const { segments, results, totalTime } = computeSRTF([
    P(1, 0, 8),
    P(2, 1, 4),
    P(3, 2, 2),
  ]);

  assert.deepEqual(segments, [
    { pid: "P1", start: 0, end: 1 },
    { pid: "P2", start: 1, end: 2 },
    { pid: "P3", start: 2, end: 4 },
    { pid: "P2", start: 4, end: 7 },
    { pid: "P1", start: 7, end: 14 },
  ]);
  assert.deepEqual(
    results.map(({ pid, finish, waiting, turnaround }) => ({ pid, finish, waiting, turnaround })),
    [
      { pid: "P1", finish: 14, waiting: 6, turnaround: 14 },
      { pid: "P2", finish: 7, waiting: 2, turnaround: 6 },
      { pid: "P3", finish: 4, waiting: 0, turnaround: 2 },
    ],
  );
  assert.equal(totalTime, 14);
});

test("records idle time before a late arrival and coalesces adjacent execution", () => {
  const { segments } = computeSRTF([P(1, 3, 2), P(2, 4, 1)]);

  assert.deepEqual(segments, [
    { pid: null, start: 0, end: 3 },
    { pid: "P1", start: 3, end: 5 },
    { pid: "P2", start: 5, end: 6 },
  ]);
});
