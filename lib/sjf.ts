// lib/sjf.ts
// Shortest Job First (non-preemptive). Pure logic, no React, so it is easy to test.
//
// Rule: whenever the CPU becomes free, pick the READY process with the smallest burst time
// and let it run to completion. Nobody can interrupt it, even if a shorter job arrives.
// Ties: smaller burst -> earlier arrival -> lower process number (P1 before P2).
import type { Process, ProcessResult, Segment } from "./fcfs";

const pidNumber = (pid: string) => parseInt(pid.replace(/\D/g, ""), 10) || 0;

function compare(a: Process, b: Process): number {
  return a.burst - b.burst || a.arrival - b.arrival || pidNumber(a.pid) - pidNumber(b.pid);
}

/** Compute the full SJF schedule (non-preemptive). */
export function computeSJF(processes: Process[]) {
  // Processes in the order they show up at the CPU
  const upcoming = [...processes].sort((a, b) => a.arrival - b.arrival || pidNumber(a.pid) - pidNumber(b.pid));
  const segments: Segment[] = [];
  const results: ProcessResult[] = [];
  let ready: Process[] = [];
  let time = 0;
  let next = 0; // index of the next process in `upcoming` that has not arrived yet

  while (results.length < processes.length) {
    // 1. Move everything that has arrived by now into the ready queue
    while (next < upcoming.length && upcoming[next].arrival <= time) ready.push(upcoming[next++]);

    // 2. Nothing ready: the CPU idles until the next arrival
    if (ready.length === 0) {
      const t = upcoming[next].arrival;
      segments.push({ pid: null, start: time, end: t });
      time = t;
      continue;
    }

    // 3. Pick the shortest job and run it all the way through
    ready.sort(compare);
    const current = ready[0];
    ready = ready.slice(1);

    const start = time;
    const finish = start + current.burst;
    segments.push({ pid: current.pid, start, end: finish });
    results.push({
      ...current,
      start,
      finish,
      turnaround: finish - current.arrival,
      waiting: start - current.arrival,
    });
    time = finish;
  }

  return { segments, results, totalTime: time };
}
