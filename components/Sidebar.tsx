"use client";

import { useState } from "react";
import { Shuffle, Trash2 } from "lucide-react";
import { APPS } from "../lib/apps";
import { PRESETS } from "../lib/presets";
import { DEFAULT_PRIORITY, MAX_PROCESSES, type Sim } from "../lib/useSimulation";
import AppLogo from "./AppLogo";

const field =
  "w-full rounded-lg border border-line bg-surface2 px-2 py-1.5 text-sm outline-none focus:border-accent";
const label = "mb-1 block text-xs font-medium text-muted";
const heading = "mb-2 text-xs font-semibold uppercase tracking-wide text-muted";
const primary =
  "flex flex-1 items-center justify-center gap-2 rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-accent-fg transition hover:brightness-95";
const secondary =
  "flex items-center justify-center gap-2 rounded-lg border border-line px-3 py-2 text-sm transition hover:bg-surface2";

export default function Sidebar({ sim }: { sim: Sim }) {
  const [arrival, setArrival] = useState(0);
  const [burst, setBurst] = useState(3);
  const [priority, setPriority] = useState(DEFAULT_PRIORITY);
  const [count, setCount] = useState(5);
  const full = sim.processes.length >= MAX_PROCESSES;
  const usesPriority = sim.algorithm === "Priority";

  return (
    <aside className="space-y-6 border-b border-line bg-surface p-4 lg:sticky lg:top-14 lg:h-[calc(100vh-3.5rem)] lg:w-72 lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r">
      {sim.algorithm === "Round Robin" && (
        <section>
          <h2 className={heading}>Round Robin settings</h2>
          <label className="block w-28">
            <span className={label}>Time quantum</span>
            <input
              type="number"
              min={1}
              className={field}
              value={sim.quantum}
              onChange={(e) => sim.setQuantum(Number(e.target.value))}
            />
          </label>
          <p className="mt-2 text-xs text-muted">Each process runs at most this long before going to the back of the queue.</p>
        </section>
      )}

      <section>
        <h2 className={heading}>Add a process</h2>
        <div className={`mb-3 grid gap-2 ${usesPriority ? "grid-cols-3" : "grid-cols-2"}`}>
          <label>
            <span className={label}>Arrival time</span>
            <input
              type="number"
              min={0}
              className={field}
              value={arrival}
              onChange={(e) => setArrival(Math.max(0, Number(e.target.value) || 0))}
            />
          </label>
          <label>
            <span className={label}>Burst time</span>
            <input
              type="number"
              min={1}
              className={field}
              value={burst}
              onChange={(e) => setBurst(Math.max(1, Number(e.target.value) || 1))}
            />
          </label>
          {usesPriority && (
            <label>
              <span className={label}>Priority</span>
              <input
                type="number"
                min={1}
                className={field}
                value={priority}
                onChange={(e) => setPriority(Math.max(1, Number(e.target.value) || 1))}
              />
            </label>
          )}
        </div>
        <div className="grid grid-cols-4 gap-2">
          {APPS.map((a) => (
            <button
              key={a.name}
              title={`Add ${a.name}`}
              disabled={full}
              onClick={() => sim.addProcess(a.name, arrival, burst, priority)}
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
              type="number"
              min={1}
              max={10}
              className={field}
              value={count}
              onChange={(e) => setCount(Number(e.target.value) || 1)}
            />
          </label>
          <button className={primary} onClick={() => sim.randomize(count)}>
            <Shuffle className="size-4" /> Generate
          </button>
        </div>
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
