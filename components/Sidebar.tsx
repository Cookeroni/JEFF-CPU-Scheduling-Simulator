"use client";

import { useState } from "react";
import { Shuffle, Trash2 } from "lucide-react";
import { APPS } from "../lib/apps";
import { PRESETS } from "../lib/presets";
import { isPriorityAlgorithm, DEFAULT_PRIORITY, MAX_PROCESSES, type Sim } from "../lib/useSimulation";
import {
  validateArrival,
  validateBurst,
  validatePriority,
  validateProcessCount,
  validateQuantum,
  type FieldResult,
} from "../lib/validation";
import AppLogo from "./AppLogo";

const field =
  "w-full rounded-lg border border-line bg-surface2 px-2 py-1.5 text-sm outline-none focus:border-accent";
const label = "mb-1 block text-xs font-medium text-muted";
const heading = "mb-2 text-xs font-semibold uppercase tracking-wide text-muted";
const primary =
  "flex flex-1 items-center justify-center gap-2 rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-accent-fg transition hover:brightness-95";
const fieldError = "border-red-500 focus:border-red-500";
const errorText = "mt-1 block text-xs text-red-500";

/** Error message for a field, or null when the input is valid. */
const errorOf = (r: FieldResult) => (r.ok ? null : r.error);

const secondary =
  "flex items-center justify-center gap-2 rounded-lg border border-line px-3 py-2 text-sm transition hover:bg-surface2";

export default function Sidebar({ sim }: { sim: Sim }) {
  // Keep what the user typed as raw text so invalid input can be shown and rejected
  // (instead of silently turning "-5" into 0 or "abc" into 1).
  const [arrivalText, setArrivalText] = useState("0");
  const [burstText, setBurstText] = useState("3");
  const [priorityText, setPriorityText] = useState(String(DEFAULT_PRIORITY));
  const [countText, setCountText] = useState("5");
  const [quantumText, setQuantumText] = useState(String(sim.quantum));
  const full = sim.processes.length >= MAX_PROCESSES;
  //const usesPriority = sim.algorithm === "Priority";
  const usesPriority = isPriorityAlgorithm(sim.algorithm);

  const arrival = validateArrival(arrivalText);
  const burst = validateBurst(burstText);
  const priority = validatePriority(priorityText);
  const count = validateProcessCount(countText);
  const quantum = validateQuantum(quantumText);
  const arrivalError = errorOf(arrival);
  const burstError = errorOf(burst);
  const priorityError = usesPriority ? errorOf(priority) : null; // only checked when the field is shown
  const countError = errorOf(count);
  const quantumError = errorOf(quantum);
  const canAdd = arrival.ok && burst.ok && (!usesPriority || priority.ok) && !full;

  const add = (app: string) => {
    if (!arrival.ok || !burst.ok) return; // never send bad values to the scheduler
    const p = usesPriority ? (priority.ok ? priority.value : null) : DEFAULT_PRIORITY;
    if (p === null) return;
    sim.addProcess(app, arrival.value, burst.value, p);
  };

  // Only a valid quantum reaches the scheduler; while the box is invalid the last good value stays in use.
  const changeQuantum = (text: string) => {
    setQuantumText(text);
    const q = validateQuantum(text);
    if (q.ok) sim.setQuantum(q.value);
  };

  return (
    <aside className="space-y-6 border-b border-line bg-surface p-4 lg:sticky lg:top-14 lg:h-[calc(100vh-3.5rem)] lg:w-72 lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r">
      {sim.algorithm === "Round Robin" && (
        <section>
          <h2 className={heading}>Round Robin settings</h2>
          <label className="block w-28">
            <span className={label}>Time quantum</span>
            <input
              type="text"
              inputMode="numeric"
              aria-invalid={!!quantumError}
              className={`${field} ${quantumError ? fieldError : ""}`}
              value={quantumText}
              onChange={(e) => changeQuantum(e.target.value)}
            />
          </label>
          {quantumError && (
            <span role="alert" className={errorText}>
              {quantumError} Still using {sim.quantum}.
            </span>
          )}
          <p className="mt-2 text-xs text-muted">Each process runs at most this long before going to the back of the queue.</p>
        </section>
      )}

      <section>
        <h2 className={heading}>Add a process</h2>
        <div className={`mb-3 grid gap-2 ${usesPriority ? "grid-cols-3" : "grid-cols-2"}`}>
          <label>
            <span className={label}>Arrival time</span>
            <input
              type="text"
              inputMode="numeric"
              aria-invalid={!!arrivalError}
              className={`${field} ${arrivalError ? fieldError : ""}`}
              value={arrivalText}
              onChange={(e) => setArrivalText(e.target.value)}
            />
            {arrivalError && <span role="alert" className={errorText}>{arrivalError}</span>}
          </label>
          <label>
            <span className={label}>Burst time</span>
            <input
              type="text"
              inputMode="numeric"
              aria-invalid={!!burstError}
              className={`${field} ${burstError ? fieldError : ""}`}
              value={burstText}
              onChange={(e) => setBurstText(e.target.value)}
            />
            {burstError && <span role="alert" className={errorText}>{burstError}</span>}
          </label>
          {usesPriority && (
            <label>
              <span className={label}>Priority</span>
              <input
                type="text"
                inputMode="numeric"
                aria-invalid={!!priorityError}
                className={`${field} ${priorityError ? fieldError : ""}`}
                value={priorityText}
                onChange={(e) => setPriorityText(e.target.value)}
              />
              {priorityError && <span role="alert" className={errorText}>{priorityError}</span>}
            </label>
          )}
        </div>
        <div className="grid grid-cols-4 gap-2">
          {APPS.map((a) => (
            <button
              key={a.name}
              title={`Add ${a.name}`}
              disabled={!canAdd}
              onClick={() => add(a.name)}
              className="flex flex-col items-center gap-1 rounded-xl border border-line p-2 transition hover:-translate-y-0.5 hover:border-accent hover:bg-surface2 disabled:opacity-40 disabled:hover:translate-y-0"
            >
              <span className="grid size-9 place-items-center rounded-full bg-white ring-1 ring-black/10">
                <AppLogo app={a} className="size-5" />
              </span>
              <span className="w-full truncate text-center text-[10px] text-muted">{a.name}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">
          {full
            ? `Maximum of ${MAX_PROCESSES} processes reached.`
            : !canAdd
              ? "Fix the highlighted field(s) to add a process."
              : usesPriority
              ? "Tap an app to add it. Lower priority number = more important."
              : "Tap an app to add it with the times above."}
        </p>
      </section>

      <section>
        <h2 className={heading}>Random processes</h2>
        <div className="flex items-end gap-2">
          <label className="w-20 shrink-0">
            <span className={label}>How many</span>
            <input
              type="text"
              inputMode="numeric"
              aria-invalid={!!countError}
              className={`${field} ${countError ? fieldError : ""}`}
              value={countText}
              onChange={(e) => setCountText(e.target.value)}
            />
          </label>
          <button
            className={`${primary} disabled:opacity-40`}
            disabled={!count.ok}
            onClick={() => count.ok && sim.randomize(count.value)}
          >
            <Shuffle className="size-4" /> Generate
          </button>
        </div>
        {countError && <span role="alert" className={errorText}>{countError} (Allowed: 1 to 10.)</span>}
        <button className={`${secondary} mt-2 w-full`} onClick={sim.clear}>
          <Trash2 className="size-4" /> Clear all
        </button>
      </section>

      <section>
        <h2 className={heading}>Preset scenarios</h2>
        <div className="space-y-2">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => sim.loadPreset(p.id)}
              className="w-full rounded-xl border border-line p-3 text-left transition hover:border-accent hover:bg-surface2"
            >
              <div className="text-sm font-medium">{p.name}</div>
              <div className="text-xs text-muted">{p.blurb}</div>
            </button>
          ))}
        </div>
      </section>
    </aside>
  );
}
