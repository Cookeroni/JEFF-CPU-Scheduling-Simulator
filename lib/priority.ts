// lib/priority.ts
// Preemptive Priority scheduling. Pure logic, no React (same style as fcfs.ts).
//
// Rules:
//   1. Who goes next?  The waiting process with the highest priority.
//   2. Ties?           Same priority -> earlier arrival (FCFS). Same arrival too -> lower process ID.
//   3. How long?       Until it finishes, or until a process with a strictly higher priority arrives.
//                      (An arrival with EQUAL priority does not interrupt; FCFS breaks the tie.)

import type { Process, ProcessResult, Segment } from "./fcfs";

/** true: 1 is more important than 3 (textbook convention). false: bigger number wins. */
export const LOWER_NUMBER_IS_HIGHER_PRIORITY = true;

export type PriorityProcess = Process & { priority: number };
export type PriorityResult = ProcessResult & PriorityProcess;

/** "P10" -> 10, so P2 sorts before P10. */
const pidNumber = (pid: string) => parseInt(pid.replace(/\D/g, ""), 10) || 0;

/** Negative if `a` should run before `b`. */
function compare(a: PriorityProcess, b: PriorityProcess): number {
  const byPriority = LOWER_NUMBER_IS_HIGHER_PRIORITY ? a.priority - b.priority : b.priority - a.priority;
  return byPriority || a.arrival - b.arrival || pidNumber(a.pid) - pidNumber(b.pid);
}

/** Compute the full preemptive-priority schedule. Same output shape as computeFCFS. */
export function computePriorityPreemptive(processes: PriorityProcess[]) {
  // Processes that haven't arrived yet, in the order they will show up
  const upcoming = [...processes].sort((a, b) => a.arrival - b.arrival || pidNumber(a.pid) - pidNumber(b.pid));
  const remaining = new Map(processes.map((p) => [p.pid, p.burst]));
  const firstStart = new Map<string, number>();
  const finishAt = new Map<string, number>();
  const segments: Segment[] = [];
  let ready: PriorityProcess[] = [];
  let time = 0;
  let next = 0; // index into `upcoming`

  // Add a Gantt segment, merging it into the previous one if the same process just keeps running
  const addSegment = (pid: string | null, start: number, end: number) => {
    if (end <= start) return;
    const last = segments[segments.length - 1];
    if (last && last.pid === pid && last.end === start) last.end = end;
    else segments.push({ pid, start, end });
  };

  while (finishAt.size < processes.length) {
    // Step 1: everyone who has arrived by now joins the ready queue
    while (next < upcoming.length && upcoming[next].arrival <= time) ready.push(upcoming[next++]);

    // Step 2: nobody ready -> the CPU idles until the next arrival
    if (ready.length === 0) {
      const t = upcoming[next].arrival;
      addSegment(null, time, t);
      time = t;
      continue;
    }

    // Step 3: pick the best process (rules 1 and 2)
    ready.sort(compare);
    const current = ready[0];
    if (!firstStart.has(current.pid)) firstStart.set(current.pid, time);

    // Step 4: run it until it finishes OR the next arrival, whichever is sooner.
    // A preemption can only happen when someone new arrives, so that's the only place we need to stop and re-check.
    const nextArrival = next < upcoming.length ? upcoming[next].arrival : Infinity;
    const end = Math.min(time + remaining.get(current.pid)!, nextArrival);
    addSegment(current.pid, time, end);
    remaining.set(current.pid, remaining.get(current.pid)! - (end - time));
    time = end;

    // Step 5: finished? record it and take it out of the queue. Otherwise it stays in `ready`,
    // and Step 3 decides on the next loop whether it keeps the CPU or a newcomer takes over.
    if (remaining.get(current.pid) === 0) {
      finishAt.set(current.pid, time);
      ready = ready.slice(1);
    }
  }

  const results: PriorityResult[] = processes
    .map((p) => {
      const finish = finishAt.get(p.pid)!;
      const turnaround = finish - p.arrival;
      return {
        ...p,
        start: firstStart.get(p.pid)!, // first time it touched the CPU
        finish,
        turnaround,
        waiting: turnaround - p.burst, // correct even when the process was split into pieces
      };
    })
    .sort((a, b) => a.start - b.start || pidNumber(a.pid) - pidNumber(b.pid));

  return { segments, results, totalTime: time };
}
