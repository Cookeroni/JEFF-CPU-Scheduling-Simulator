"use client";

import { Fragment, useEffect } from "react";
import { Pause, Play, RotateCcw, SkipForward, StepBack, StepForward } from "lucide-react";
import { SPEEDS, type Sim } from "../lib/useSimulation";

const ic =
  "grid size-9 place-items-center rounded-lg text-muted transition hover:bg-surface2 hover:text-fg disabled:opacity-30 disabled:hover:bg-transparent";

export default function Dock({ sim }: { sim: Sim }) {
  const { time, totalTime, playing, speedMs, results, appOf } = sim;
  const empty = totalTime === 0;
  const pct = (t: number) => `${totalTime ? (t / totalTime) * 100 : 0}%`;
  const pad = (n: number) => String(n).padStart(2, "0");

  // Keyboard shortcuts: Space = play/pause, ←/→ = step, Home/End = jump
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const isRange = el instanceof HTMLInputElement && el.type === "range";
      const typing = (el.tagName === "INPUT" && !isRange) || el.tagName === "SELECT" || el.tagName === "TEXTAREA";
      if (typing) return;
      if (e.key === " ") {
        if (el.tagName === "BUTTON") return; // let a focused button handle its own Space
        e.preventDefault();
        sim.togglePlay();
        return;
      }
      if (isRange) return; // the slider already handles arrows natively
      if (e.key === "ArrowLeft") sim.back();
      else if (e.key === "ArrowRight") sim.next();
      else if (e.key === "Home") sim.reset();
      else if (e.key === "End") sim.toEnd();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/80 backdrop-blur-md lg:left-72">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
        <div className="flex items-center gap-1">
          <button className={ic} onClick={sim.reset} disabled={empty} aria-label="Reset" title="Reset (Home)">
            <RotateCcw className="size-4" />
          </button>
          <button className={ic} onClick={sim.back} disabled={time === 0} aria-label="Back" title="Back (←)">
            <StepBack className="size-5" />
          </button>
          <button
            onClick={sim.togglePlay}
            disabled={empty}
            aria-label={playing ? "Pause" : "Play"}
            title="Play / pause (Space)"
            className="grid size-11 place-items-center rounded-full bg-accent text-accent-fg shadow transition hover:brightness-95 disabled:opacity-40"
          >
            {playing ? <Pause className="size-5" /> : <Play className="size-5" />}
          </button>
          <button className={ic} onClick={sim.next} disabled={time >= totalTime} aria-label="Next" title="Next (→)">
            <StepForward className="size-5" />
          </button>
          <button className={ic} onClick={sim.toEnd} disabled={time >= totalTime} aria-label="End" title="End">
            <SkipForward className="size-4" />
          </button>
        </div>

        {/* scrubber with arrival (dot) and finish (diamond) markers */}
        <div className="min-w-[180px] flex-1">
          <input
            type="range"
            aria-label="Simulation time"
            min={0}
            max={totalTime}
            value={time}
            disabled={empty}
            onChange={(e) => sim.seek(Number(e.target.value))}
            className="w-full accent-amber-400"
          />
          <div className="relative mx-2 h-3">
            {results.map((r) => (
              <Fragment key={r.pid}>
                <span
                  title={`${appOf[r.pid].name} (${r.pid}) arrives, t=${r.arrival}`}
                  className="absolute top-0.5 size-2 -translate-x-1/2 rounded-full"
                  style={{ left: pct(r.arrival), background: appOf[r.pid].color }}
                />
                <span
                  title={`${appOf[r.pid].name} (${r.pid}) finishes, t=${r.finish}`}
                  className="absolute top-0.5 size-2 -translate-x-1/2 rotate-45 border-2"
                  style={{ left: pct(r.finish), borderColor: appOf[r.pid].color }}
                />
              </Fragment>
            ))}
          </div>
        </div>

        <div className="font-mono text-2xl font-semibold tabular-nums">
          {pad(time)}
          <span className="text-sm font-normal text-muted"> / {pad(totalTime)}</span>
        </div>

        <div className="flex rounded-lg bg-surface2 p-0.5 text-xs font-medium">
          {SPEEDS.map((s) => (
            <button
              key={s.ms}
              onClick={() => sim.setSpeedMs(s.ms)}
              className={`rounded-md px-2.5 py-1 transition ${
                speedMs === s.ms ? "bg-accent text-accent-fg shadow-sm" : "text-muted hover:text-fg"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
