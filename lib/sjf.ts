// lib/sjf.ts
// Pure non-preemptive SJF logic. No React in here, so it's easy to test and reuse.

export type Process = { pid: string; arrival: number; burst: number; app: string };

// pid === null means the CPU is idle
export type Segment = { pid: string | null; start: number; end: number };

export type ProcessResult = Process & {
  start: number;
  finish: number;
  waiting: number; // start - arrival
  turnaround: number; // finish - arrival
};

export type Status = "NOT_ARRIVED" | "READY" | "RUNNING" | "DONE";

export type ProcessSnapshot = ProcessResult & {
  status: Status;
  remaining: number;
};

export type SimEvent = { time: number; order: number; text: string };

/** Compute the full SJF schedule (non-preemptive). */
export function computeSJF(processes: Process[]) {
  // Keep original input order for deterministic tie-breaking
  const remaining = processes.map((p, idx) => ({ p, idx }));
  const segments: Segment[] = [];
  const results: ProcessResult[] = [];
  let time = 0;

  while (remaining.length > 0) {
    const ready = remaining.filter((item) => item.p.arrival <= time);

    if (ready.length === 0) {
      // Jump to the next arrival and record a CPU idle segment
      const nextArrival = Math.min(...remaining.map((item) => item.p.arrival));
      segments.push({ pid: null, start: time, end: nextArrival });
      time = nextArrival;
      continue;
    }

    // Pick shortest burst; break ties by arrival time, then input order
    ready.sort(
      (a, b) =>
        a.p.burst - b.p.burst ||
        a.p.arrival - b.p.arrival ||
        a.idx - b.idx
    );

    const chosen = ready[0];
    const remIndex = remaining.findIndex((item) => item.idx === chosen.idx);
    remaining.splice(remIndex, 1);

    const { p } = chosen;
    const start = time;
    const finish = start + p.burst;
    segments.push({ pid: p.pid, start, end: finish });
    results.push({
      ...p,
      start,
      finish,
      waiting: start - p.arrival,
      turnaround: finish - p.arrival,
    });
    time = finish;
  }

  return { segments, results, totalTime: time };
}

/** State of every process at time t (after t time units have elapsed). */
export function snapshotAt(results: ProcessResult[], t: number): ProcessSnapshot[] {
  return results.map((r) => {
    let status: Status;
    let remainingBurst = r.burst;
    if (t < r.arrival) status = "NOT_ARRIVED";
    else if (t >= r.finish) {
      status = "DONE";
      remainingBurst = 0;
    } else if (t >= r.start) {
      status = "RUNNING";
      remainingBurst = r.finish - t;
    } else status = "READY";
    return { ...r, status, remaining: remainingBurst };
  });
}

/** Human-readable event log up to and including time t. */
export function eventsUpTo(results: ProcessResult[], t: number): SimEvent[] {
  const ev: SimEvent[] = [];
  for (const r of results) {
    ev.push({ time: r.arrival, order: 1, text: `${r.app} (${r.pid}) arrives and joins the ready queue` });
    ev.push({ time: r.start, order: 2, text: `${r.app} (${r.pid}) is dispatched to the CPU` });
    ev.push({
      time: r.finish,
      order: 0,
      text: `${r.app} (${r.pid}) finishes (TAT = ${r.turnaround}, WT = ${r.waiting})`,
    });
  }
  // finish -> arrive -> dispatch when events share the same time
  return ev.filter((e) => e.time <= t).sort((a, b) => a.time - b.time || a.order - b.order);
}