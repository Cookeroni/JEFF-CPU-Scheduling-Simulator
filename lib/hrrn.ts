// Highest Response Ratio Next

import type { Process, ProcessResult, Segment } from "./fcfs";

const pidNumber = (pid: string) => parseInt(pid.replace(/\D/g, ""), 10) || 0;

export const responseRatio = (p: Process, time: number) => (time - p.arrival + p.burst) / p.burst;

function compareAt(time: number) {
  return (a: Process, b: Process): number => {
    const ratioA = (time - a.arrival + a.burst) * b.burst;
    const ratioB = (time - b.arrival + b.burst) * a.burst;
    return ratioB - ratioA || a.arrival - b.arrival || pidNumber(a.pid) - pidNumber(b.pid);
  };
}

export function computeHRRN(processes: Process[]) {
  const upcoming = [...processes].sort((a, b) => a.arrival - b.arrival || pidNumber(a.pid) - pidNumber(b.pid));
  const segments: Segment[] = [];
  const results: ProcessResult[] = [];
  let ready: Process[] = [];
  let time = 0;
  let next = 0;

  while (results.length < processes.length) {
    while (next < upcoming.length && upcoming[next].arrival <= time) ready.push(upcoming[next++]);

    if (ready.length === 0) {
      const t = upcoming[next].arrival;
      segments.push({ pid: null, start: time, end: t });
      time = t;
      continue;
    }

    ready.sort(compareAt(time));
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
