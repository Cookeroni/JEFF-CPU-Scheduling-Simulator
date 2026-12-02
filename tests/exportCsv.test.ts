// tests/exportCsv.test.ts — checks the CSV export content.
// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { computeFCFS } from "../lib/fcfs.ts";
import { csvCell, resultsToCsv } from "../lib/exportCsv.ts";

test("CSV has header, one row per process, and 2-decimal averages", () => {
  const { results } = computeFCFS([
    { pid: "P1", app: "Spotify", arrival: 0, burst: 3 },
    { pid: "P2", app: "Discord", arrival: 1, burst: 2 },
    { pid: "P3", app: "Zoom", arrival: 2, burst: 1 },
  ]);
  const lines = resultsToCsv(results).trimEnd().split("\r\n");
  assert.deepEqual(lines, [
    "Algorithm,FCFS",
    "",
    "PID,Application,Arrival Time,Burst Time,Start Time,Completion Time,Turnaround Time,Waiting Time",
    "P1,Spotify,0,3,0,3,3,0",
    "P2,Discord,1,2,3,5,4,2",
    "P3,Zoom,2,1,5,6,4,3",
    "",
    "Average Turnaround Time,3.67",
    "Average Waiting Time,1.67",
  ]);
});

test("rows are ordered P1..P10 numerically, not alphabetically", () => {
  const { results } = computeFCFS([
    { pid: "P10", app: "A", arrival: 0, burst: 1 },
    { pid: "P2", app: "B", arrival: 1, burst: 1 },
  ]);
  const pids = resultsToCsv(results).split("\r\n").slice(3, 5).map((l) => l.split(",")[0]);
  assert.deepEqual(pids, ["P2", "P10"]);
});

test("cells with commas or quotes are escaped", () => {
  assert.equal(csvCell("Google Chrome"), "Google Chrome");
  assert.equal(csvCell("a,b"), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
});

test("empty results still give a valid file", () => {
  assert.match(resultsToCsv([]), /Average Waiting Time,0\.00/);
});

test("Priority runs add a Priority column; Round Robin runs add the time quantum", () => {
  const { results } = computeFCFS([
    { pid: "P1", app: "Spotify", arrival: 0, burst: 2 },
    { pid: "P2", app: "Zoom", arrival: 0, burst: 1 },
  ]);
  const pri = resultsToCsv(results, "Priority", { priorityOf: { P1: 3, P2: 1 } }).split("\r\n");
  assert.equal(pri[0], "Algorithm,Priority");
  assert.equal(pri[2], "PID,Application,Arrival Time,Burst Time,Priority,Start Time,Completion Time,Turnaround Time,Waiting Time");
  assert.equal(pri[3], "P1,Spotify,0,2,3,0,2,2,0");

  const rr = resultsToCsv(results, "Round Robin", { quantum: 4 }).split("\r\n");
  assert.deepEqual(rr.slice(0, 2), ["Algorithm,Round Robin", "Time Quantum,4"]);
  assert.equal(rr[3], "PID,Application,Arrival Time,Burst Time,Start Time,Completion Time,Turnaround Time,Waiting Time");
});
