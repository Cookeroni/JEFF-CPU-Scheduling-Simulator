"use client";

import { useState } from "react";
import { CircleHelp, Moon, PlaneTakeoff, Sun } from "lucide-react";
import type { Algorithm } from "../lib/useSimulation";

// UPDATED: Added more options here
const ALGOS: Algorithm[] = ["FCFS", "SJF"];
const COMING_SOON = ["SRTF", "Round Robin", "Priority"];
const SHORTCUTS = [
  ["Space", "Play / pause"],
  ["← →", "Step back / forward"],
  ["Home / End", "Jump to start / end"],
];

const iconBtn =
  "grid size-9 place-items-center rounded-lg text-muted transition hover:bg-surface2 hover:text-fg";

function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  try {
    localStorage.setItem("theme", dark ? "dark" : "light");
  } catch {}
}

type TopBarProps = {
  algorithm: Algorithm;
  selectAlgorithm: (algo: Algorithm) => void;
};

export default function TopBar({ algorithm, selectAlgorithm }: TopBarProps) {
  const [helpOpen, setHelpOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-line bg-surface/80 px-4 backdrop-blur-md">
      <div className="flex items-center gap-2">
        <span className="grid size-8 place-items-center rounded-lg bg-accent text-accent-fg shadow-sm">
          <PlaneTakeoff className="size-4" />
        </span>
        <div className="leading-tight">
          <div className="font-semibold">Ground Control</div>
          <div className="hidden text-[11px] text-muted sm:block">CPU scheduling on the tarmac</div>
        </div>
      </div>

      {/* UPDATED: algorithm switcher */}
      <nav className="mx-auto flex gap-1 overflow-x-auto rounded-xl bg-surface2 p-1 text-sm">
        {ALGOS.map((name) => {
          const active = algorithm === name;
          return (
            <button
              key={name}
              type="button"
              onClick={() => selectAlgorithm(name)}
              className={
                active
                  ? "whitespace-nowrap rounded-lg bg-accent px-3 py-1 font-medium text-accent-fg shadow-sm"
                  : "whitespace-nowrap rounded-lg px-3 py-1 text-muted transition hover:bg-surface hover:text-fg"
              }
            >
              {name}
            </button>
          );
        })}

        {COMING_SOON.map((name) => (
          <button
            key={name}
            type="button"
            disabled
            title="Coming soon"
            className="flex cursor-not-allowed items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1 text-muted opacity-70"
          >
            {name}
            <span className="hidden rounded bg-line px-1 text-[9px] uppercase md:inline">soon</span>
          </button>
        ))}
      </nav>

      <div className="relative flex items-center gap-1">
        <button className={iconBtn} aria-label="Help and shortcuts" onClick={() => setHelpOpen((o) => !o)}>
          <CircleHelp className="size-5" />
        </button>
        <button className={iconBtn} aria-label="Toggle day / night theme" onClick={toggleTheme}>
          <Sun className="hidden size-5 dark:block" />
          <Moon className="size-5 dark:hidden" />
        </button>

        {helpOpen && (
          <div className="absolute right-0 top-11 w-64 rounded-xl border border-line bg-surface p-3 text-sm shadow-xl">
            <div className="mb-2 font-semibold">Keyboard shortcuts</div>
            <ul className="space-y-1.5">
              {SHORTCUTS.map(([k, d]) => (
                <li key={k} className="flex items-center justify-between gap-3">
                  <kbd className="rounded border border-line bg-surface2 px-1.5 py-0.5 font-mono text-xs">{k}</kbd>
                  <span className="text-muted">{d}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </header>
  );
}
