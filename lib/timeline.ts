import type { ProcessResult, ProcessSnapshot, Segment, SimEvent, Status } from "./fcfs";

export function snapshotFromSegments(results: ProcessResult[], segments: Segment[], t: number): ProcessSnapshot[] {
  return results.map((r) => {
    const own = segments.filter((s) => s.pid === r.pid);
    const ran = own.reduce((sum, s) => sum + Math.max(0, Math.min(s.end, t) - s.start), 0);
    let status: Status;
    if (t < r.arrival) status = "NOT_ARRIVED";
    else if (t >= r.finish) status = "DONE";
    else if (own.some((s) => s.start <= t && t < s.end)) status = "RUNNING";
    else status = "READY";
    return { ...r, status, remaining: status === "DONE" ? 0 : r.burst - ran };
  });
}

export function readyQueueAt(snap: ProcessSnapshot[], segments: Segment[], t: number): string[] {
  const nextRun = (pid: string) => segments.find((s) => s.pid === pid && s.start >= t)?.start ?? Infinity;
  return snap
    .filter((p) => p.status === "READY")
    .map((p) => ({ pid: p.pid, at: nextRun(p.pid) }))
    .sort((a, b) => a.at - b.at)
    .map((p) => p.pid);
}

export function eventsFromSegments(
  results: ProcessResult[],
  segments: Segment[],
  t: number,
  interruptedText: string,
): SimEvent[] {
  const ev: SimEvent[] = [];
  for (const r of results) {
    const name = `${r.app} (${r.pid})`;
    ev.push({ time: r.arrival, order: 1, text: `${name} arrives and joins the ready queue` });
    segments
      .filter((s) => s.pid === r.pid)
      .forEach((s, i) => {
        ev.push({ time: s.start, order: 2, text: `${name} ${i === 0 ? "is dispatched to the CPU" : "resumes on the CPU"}` });
        if (s.end < r.finish) ev.push({ time: s.end, order: 1.5, text: `${name} ${interruptedText}` });
      });
    ev.push({ time: r.finish, order: 0, text: `${name} finishes (TAT = ${r.turnaround}, WT = ${r.waiting})` });
  }
  return ev.filter((e) => e.time <= t).sort((a, b) => a.time - b.time || a.order - b.order);
}
