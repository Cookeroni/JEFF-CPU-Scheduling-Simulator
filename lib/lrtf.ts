// Longest Remaining Time First

import type { Process, ProcessResult, Segment } from "./fcfs";

const pidNumber = (pid: string) => parseInt(pid.replace(/\D/g, ""), 10) || 0;

export function computeLRTF(processes: Process[]) {
  const upcoming = [...processes].sort((a, b) => a.arrival - b.arrival || pidNumber(a.pid) - pidNumber(b.pid));
  const remaining = new Map(processes.map((p) => [p.pid, p.burst]));
  const firstStart = new Map<string, number>();
  const finishAt = new Map<string, number>();
  const segments: Segment[] = [];
  let ready: Process[] = [];
  let time = 0;
  let next = 0;

  const compare = (a: Process, b: Process): number =>
    remaining.get(b.pid)! - remaining.get(a.pid)! || a.arrival - b.arrival || pidNumber(a.pid) - pidNumber(b.pid);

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
    const end = Math.min(time + 1, time + remaining.get(current.pid)!, nextArrival);
    addSegment(current.pid, time, end);
    remaining.set(current.pid, remaining.get(current.pid)! - (end - time));
    time = end;

    if (remaining.get(current.pid) === 0) {
      finishAt.set(current.pid, time);
      ready = ready.slice(1);
    }
  }

  const results: ProcessResult[] = processes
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
