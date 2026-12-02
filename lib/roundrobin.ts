import type { Process, ProcessResult, Segment } from "./fcfs";

export const DEFAULT_QUANTUM = 4;

const pidNumber = (pid: string) => parseInt(pid.replace(/\D/g, ""), 10) || 0;

export function computeRoundRobin(processes: Process[], quantum: number = DEFAULT_QUANTUM) {
  const q = Number.isFinite(quantum) && quantum > 0 ? quantum : DEFAULT_QUANTUM;
  const upcoming = [...processes].sort((a, b) => a.arrival - b.arrival || pidNumber(a.pid) - pidNumber(b.pid));
  const remaining = new Map(processes.map((p) => [p.pid, p.burst]));
  const firstStart = new Map<string, number>();
  const finishAt = new Map<string, number>();
  const segments: Segment[] = [];
  const queue: Process[] = [];
  let time = 0;
  let next = 0;

  const admitArrivals = () => {
    while (next < upcoming.length && upcoming[next].arrival <= time) queue.push(upcoming[next++]);
  };

  const addSegment = (pid: string | null, start: number, end: number) => {
    if (end <= start) return;
    const last = segments[segments.length - 1];
    if (last && last.pid === pid && last.end === start) last.end = end;
    else segments.push({ pid, start, end });
  };

  while (finishAt.size < processes.length) {
    admitArrivals();

    if (queue.length === 0) {
      const t = upcoming[next].arrival;
      addSegment(null, time, t);
      time = t;
      continue;
    }

    const current = queue.shift()!;
    if (!firstStart.has(current.pid)) firstStart.set(current.pid, time);

    const run = Math.min(q, remaining.get(current.pid)!);
    addSegment(current.pid, time, time + run);
    time += run;
    remaining.set(current.pid, remaining.get(current.pid)! - run);

    admitArrivals();

    if (remaining.get(current.pid) === 0) finishAt.set(current.pid, time);
    else queue.push(current);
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

  return { segments, results, totalTime: time, quantum: q };
}
