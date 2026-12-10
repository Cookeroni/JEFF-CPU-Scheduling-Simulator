"use client";

import { useEffect, useMemo, useState } from "react";
import { computeFCFS, eventsUpTo, snapshotAt, type Process } from "./fcfs";
import { computePriority, type PriorityProcess } from "./priority";
import { computePriorityPreemptive } from "./prepriority";
import { computeRoundRobin, DEFAULT_QUANTUM } from "./roundrobin";
import { computeLJF } from "./ljf";
import { computeHRRN } from "./hrrn";
import { computeLRTF } from "./lrtf";
import { computeSJF } from "./sjf";
import { computeSRTF } from "./srtf";
import { eventsFromSegments, readyQueueAt, snapshotFromSegments } from "./timeline";
import { APPS, appByName, type AppInfo } from "./apps";
import { PRESETS } from "./presets";
// import { isValidProcessInput } from "./validation";
import { applyProcessEdit, isValidProcessInput, type ProcessChanges } from "./validation";

export const SPEEDS = [
  { label: "0.5×", ms: 1600 },
  { label: "1×", ms: 800 },
  { label: "2×", ms: 400 },
];

export const MAX_PROCESSES = 10;

//export const ALGORITHMS = ["FCFS", "Round Robin", "Priority", "LJF", "HRRN", "LRTF"] as const;
export const ALGORITHMS = [
  "FCFS",
  "SJF",
  "SRTF",
  "Round Robin",
  "Priority (Non-preemptive)",
  "Priority (Preemptive)",
  "LJF",
  "HRRN",
  "LRTF",
] as const;
export type Algorithm = (typeof ALGORITHMS)[number];

// Extra-credit algorithms, listed under "Other" in the top bar
export const OTHER_ALGORITHMS: { id: Algorithm; name: string }[] = [
  { id: "LJF", name: "Longest Job First" },
  { id: "HRRN", name: "Highest Response Ratio Next" },
  { id: "LRTF", name: "Longest Remaining Time First" },
];

// The two Priority variants, chosen from the "Priority" dropdown in the top bar
export const PRIORITY_ALGORITHMS: { id: Algorithm; name: string; hint: string }[] = [
  { id: "Priority (Non-preemptive)", name: "Non-preemptive", hint: "Runs to completion, no interruptions" },
  { id: "Priority (Preemptive)", name: "Preemptive", hint: "A higher-priority arrival interrupts it" },
];

/** True for both Priority variants: they share the Priority input, the Priority column and the CSV column. */
export const isPriorityAlgorithm = (a: Algorithm) => PRIORITY_ALGORITHMS.some((p) => p.id === a);

export const DEFAULT_PRIORITY = 1;

// The priority below is preemptive
// const INTERRUPTED_TEXT: Record<Algorithm, string> = {
//   FCFS: "",
//   SJF:"",
//   SRTF: "is preempted by a process with less time left and returns to the ready queue",
//   "Round Robin": "uses up its time slice and goes to the back of the ready queue",
//   Priority: "is preempted by a higher-priority process and returns to the ready queue",
//   LJF: "",
//   HRRN: "",
//   LRTF: "is overtaken by a process with more time left and returns to the ready queue",
// };

const INTERRUPTED_TEXT: Record<Algorithm, string> = {
  FCFS: "",
  SJF:"",
  SRTF: "is preempted by a process with less time left and returns to the ready queue",
  "Round Robin": "uses up its time slice and goes to the back of the ready queue",
  "Priority (Non-preemptive)": "",
  "Priority (Preemptive)": "is preempted by a higher-priority process and returns to the ready queue",
  LJF: "",
  HRRN: "",
  LRTF: "is overtaken by a process with more time left and returns to the ready queue",
};

const withPriority = (list: Process[]): PriorityProcess[] =>
  list.map((p) => ({ priority: DEFAULT_PRIORITY, ...p }));

/** All simulation state + actions in one place, shared by every component. */
export function useSimulation() {
  const [processes, setProcesses] = useState<PriorityProcess[]>(withPriority(PRESETS[0].processes));
  const [algorithm, setAlgorithmState] = useState<Algorithm>("FCFS");
  const [quantum, setQuantumState] = useState(DEFAULT_QUANTUM);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(800);
  const [hoverPid, setHoverPid] = useState<string | null>(null); // for cross-highlighting

  const { segments, results, totalTime } = useMemo(() => {
    if (algorithm === "SJF") return computeSJF(processes);
    if (algorithm === "SRTF") return computeSRTF(processes);
    if (algorithm === "Round Robin") return computeRoundRobin(processes, quantum);
    if (algorithm === "Priority (Non-preemptive)") return computePriority(processes);
    if (algorithm === "Priority (Preemptive)") return computePriorityPreemptive(processes);
    if (algorithm === "LJF") return computeLJF(processes);
    if (algorithm === "HRRN") return computeHRRN(processes);
    if (algorithm === "LRTF") return computeLRTF(processes);
    return computeFCFS(processes);
  }, [algorithm, processes, quantum]);

  // FCFS keeps its original helpers; the preemptive algorithms read status from the Gantt segments
  const snap = useMemo(
    () => (algorithm === "FCFS" ? snapshotAt(results, time) : snapshotFromSegments(results, segments, time)),
    [algorithm, results, segments, time],
  );
  const events = useMemo(
    () =>
      algorithm === "FCFS"
        ? eventsUpTo(results, time)
        : eventsFromSegments(results, segments, time, INTERRUPTED_TEXT[algorithm]),
    [algorithm, results, segments, time],
  );
  const readyQueue = useMemo(() => readyQueueAt(snap, segments, time), [snap, segments, time]);
  const appOf = useMemo(() => {
    const map: Record<string, AppInfo> = {};
    processes.forEach((p) => (map[p.pid] = appByName(p.app)));
    return map;
  }, [processes]);
  const finished = totalTime > 0 && time >= totalTime;

  const metrics = useMemo(() => {
    const n = results.length;
    const busy = results.reduce((s, r) => s + r.burst, 0);
    const sum = (k: "waiting" | "turnaround") => results.reduce((s, r) => s + r[k], 0);
    return {
      avgWait: n ? sum("waiting") / n : 0,
      avgTurnaround: n ? sum("turnaround") / n : 0,
      avgResponse: n ? results.reduce((s, r) => s + (r.start - r.arrival), 0) / n : 0,
      utilization: totalTime ? (busy / totalTime) * 100 : 0,
      throughput: totalTime ? n / totalTime : 0,
    };
  }, [results, totalTime]);

  // ---- auto-play ----
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setTime((t) => Math.min(t + 1, totalTime)), speedMs);
    return () => clearInterval(id);
  }, [playing, speedMs, totalTime]);

  useEffect(() => {
    if (playing && time >= totalTime) setPlaying(false);
  }, [playing, time, totalTime]);

  // ---- playback controls ----
  const seek = (t: number) => {
    setPlaying(false);
    setTime(Math.max(0, Math.min(totalTime, t)));
  };
  const reset = () => seek(0);
  const back = () => seek(time - 1);
  const next = () => seek(time + 1);
  const toEnd = () => seek(totalTime);
  const togglePlay = () => {
    if (!playing && time >= totalTime) setTime(0); // replay from the start
    setPlaying((p) => !p);
  };

  // ---- editing processes (always restarts the simulation) ----
  const restart = () => {
    setPlaying(false);
    setTime(0);
  };
  const load = (list: PriorityProcess[]) => {
    setProcesses(list);
    restart();
  };
  const setAlgorithm = (a: Algorithm) => {
    setAlgorithmState(a);
    restart();
  };
  const setQuantum = (q: number) => {
    setQuantumState(Number.isFinite(q) && q > 0 ? Math.floor(q) : DEFAULT_QUANTUM);
    restart();
  };
  const addProcess = (app: string, arrival: number, burst: number, priority = DEFAULT_PRIORITY) => {
    if (processes.length >= MAX_PROCESSES) return;
    if (!isValidProcessInput(arrival, burst, priority)) return; // safety net: invalid input never reaches the scheduler
    const maxId = Math.max(0, ...processes.map((p) => parseInt(p.pid.slice(1), 10)));
    load([...processes, { pid: `P${maxId + 1}`, app, arrival, burst, priority }]);
  };
  const removeProcess = (pid: string) => load(processes.filter((p) => p.pid !== pid));
  const updateProcess = (pid: string, changes: ProcessChanges) => {
  const next = applyProcessEdit(processes, pid, changes);
    if (!next) return false;
    load(next); // like add/remove, an edit restarts the run from t = 0
    return true;
  };
  const clear = () => load([]);
  const randomize = (count: number) => {
    const n = Math.max(1, Math.min(10, count));
    const pool = [...APPS].sort(() => Math.random() - 0.5);
    load(
      Array.from({ length: n }, (_, i) => ({
        pid: `P${i + 1}`,
        app: pool[i % pool.length].name,
        arrival: Math.floor(Math.random() * 11), // 0..10
        burst: 1 + Math.floor(Math.random() * 8), // 1..8
        priority: 1 + Math.floor(Math.random() * 5), // 1..5
      })),
    );
  };
  const loadPreset = (id: string) => load(withPriority(PRESETS.find((p) => p.id === id)?.processes ?? []));

  return {
    processes, segments, results, snap, events, readyQueue, appOf, metrics,
    algorithm, setAlgorithm, quantum, setQuantum,
    time, totalTime, finished, playing, speedMs, setSpeedMs, hoverPid, setHoverPid,
    seek, reset, back, next, toEnd, togglePlay,
    addProcess, removeProcess, updateProcess,clear, randomize, loadPreset,
  };
}

export type Sim = ReturnType<typeof useSimulation>;
