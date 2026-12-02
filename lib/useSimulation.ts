"use client";

import { useEffect, useMemo, useState } from "react";
import { computeFCFS, eventsUpTo, snapshotAt, type Process } from "./fcfs";
import { computeSJF } from "./sjf";
import { APPS, appByName, type AppInfo } from "./apps";
import { PRESETS } from "./presets";

// ADDED: Allow for more algorithms in the future, so we can switch between them
export type Algorithm = "FCFS" | "SJF";

export const ALGORITHMS: { id: Algorithm; label: string }[] = [
  { id: "FCFS", label: "FCFS" },
  { id: "SJF", label: "SJF (Non-preemptive)" },
];

export const SPEEDS = [
  { label: "0.5×", ms: 1600 },
  { label: "1×", ms: 800 },
  { label: "2×", ms: 400 },
];

export const MAX_PROCESSES = 10;

/** All simulation state + actions in one place, shared by every component. */
export function useSimulation() {
  const [algorithm, setAlgorithm] = useState<Algorithm>("FCFS");
  const [processes, setProcesses] = useState<Process[]>(PRESETS[0].processes);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(800);
  const [hoverPid, setHoverPid] = useState<string | null>(null); // for cross-highlighting

  // ADDED: Algorithm & process editing (always restarts the simulation)
  const selectAlgorithm = (nextAlgo: Algorithm) => {
    setAlgorithm(nextAlgo);
    setPlaying(false);
    setTime(0);
  };

  // UPDATED: Now allows more algorithms to be used
  const { segments, results, totalTime } = useMemo(() => {
    switch (algorithm) {
      case "SJF":
        return computeSJF(processes);
      case "FCFS":
      default:
        return computeFCFS(processes);
    }
  }, [algorithm, processes]);
  const snap = useMemo(() => snapshotAt(results, time), [results, time]);
  const events = useMemo(() => eventsUpTo(results, time), [results, time]);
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
  const load = (list: Process[]) => {
    setProcesses(list);
    setPlaying(false);
    setTime(0);
  };
  const addProcess = (app: string, arrival: number, burst: number) => {
    if (processes.length >= MAX_PROCESSES) return;
    const maxId = Math.max(0, ...processes.map((p) => parseInt(p.pid.slice(1), 10)));
    load([...processes, { pid: `P${maxId + 1}`, app, arrival, burst }]);
  };
  const removeProcess = (pid: string) => load(processes.filter((p) => p.pid !== pid));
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
      })),
    );
  };
  const loadPreset = (id: string) => load(PRESETS.find((p) => p.id === id)?.processes ?? []);

  // UPDATED: Added algorithm state and setter to the returned object so that TopBar can control it
  return {
    algorithm, selectAlgorithm, setAlgorithm: selectAlgorithm,
    processes, segments, results, snap, events, appOf, metrics,
    time, totalTime, finished, playing, speedMs, setSpeedMs, hoverPid, setHoverPid,
    seek, reset, back, next, toEnd, togglePlay,
    addProcess, removeProcess, clear, randomize, loadPreset,
  };
}

export type Sim = ReturnType<typeof useSimulation>;
