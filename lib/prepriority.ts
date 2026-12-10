// Preemptive Priority

import type { Process, ProcessResult, Segment } from "./fcfs";

export const LOWER_NUMBER_IS_HIGHER_PRIORITY = true;

export type PriorityProcess = Process & { priority: number };
export type PriorityResult = ProcessResult & PriorityProcess;

const pidNumber = (pid: string) => parseInt(pid.replace(/\D/g, ""), 10) || 0;

function compare(a: PriorityProcess, b: PriorityProcess): number {
  const byPriority = LOWER_NUMBER_IS_HIGHER_PRIORITY ? a.priority - b.priority : b.priority - a.priority;
  return byPriority || a.arrival - b.arrival || pidNumber(a.pid) - pidNumber(b.pid);
}

export function computePriorityPreemptive(processes: PriorityProcess[]) {
  const upcoming = [...processes].sort((a, b) => a.arrival - b.arrival || pidNumber(a.pid) - pidNumber(b.pid));
  const remaining = new Map(processes.map((p) => [p.pid, p.burst]));
  const firstStart = new Map<string, number>();
  const finishAt = new Map<string, number>();
  const segments: Segment[] = [];
  let ready: PriorityProcess[] = [];
  let time = 0;
  let next = 0;

  const addSegment = (pid: string | null, start: number, end: number) => {
    if (end <= start) return;
    const last = segments[segments.length - 1];
    if (last && last.pid === pid && last.end === start) last.end = end;
    else segments.push({ pid, start, end });
  };

  while (finishAt.size < processes.length) {
    while (next < upcoming.length && upcoming[next].arrival <= time) ready.push(upcoming[next++]);

    if (ready.length === 0) {
      const t = upcoming[next].arrival;
      addSegment(null, time, t);
      time = t;
      continue;
    }

    ready.sort(compare);
    const current = ready[0];
    if (!firstStart.has(current.pid)) firstStart.set(current.pid, time);

    const nextArrival = next < upcoming.length ? upcoming[next].arrival : Infinity;
    const end = Math.min(time + remaining.get(current.pid)!, nextArrival);
    addSegment(current.pid, time, end);
    remaining.set(current.pid, remaining.get(current.pid)! - (end - time));
    time = end;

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
        start: firstStart.get(p.pid)!,
        finish,
        turnaround,
        waiting: turnaround - p.burst,
      };
    })
    .sort((a, b) => a.start - b.start || pidNumber(a.pid) - pidNumber(b.pid));

  return { segments, results, totalTime: time };
}
