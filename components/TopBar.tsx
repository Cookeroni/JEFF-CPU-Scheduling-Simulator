"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, CircleHelp, Moon, PlaneTakeoff, Sun } from "lucide-react";
import { ALGORITHMS, OTHER_ALGORITHMS, type Algorithm, type Sim } from "../lib/useSimulation";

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

const isReady = (name: string): name is Algorithm => (ALGORITHMS as readonly string[]).includes(name);

/* ---------- "Other" dropdown for the extra-credit algorithms ---------- */
function OtherMenu({ sim }: { sim: Sim }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const active = OTHER_ALGORITHMS.find((a) => a.id === sim.algorithm);

  // close when clicking anywhere else or pressing Escape
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-1 font-medium transition ${
          active ? "bg-accent text-accent-fg shadow-sm" : "text-muted hover:text-fg"
        }`}
      >
        {active ? active.id : "Other"}
        <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-10 z-40 w-64 rounded-xl sm:w-72 border border-line bg-surface p-1 shadow-xl">
          <div className="px-2 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
            Other algorithms
          </div>
          {OTHER_ALGORITHMS.map((a) => (
            <button
              key={a.id}
              role="menuitem"
              onClick={() => {
                sim.setAlgorithm(a.id);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left text-sm transition hover:bg-surface2 ${
                sim.algorithm === a.id ? "font-semibold" : ""
              }`}
            >
              <span>{a.name}</span>
              <span className="rounded bg-surface2 px-1.5 py-0.5 font-mono text-[11px] text-muted">{a.id}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function TopBar({ sim }: { sim: Sim }) {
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

      {/* algorithm switcher */}
      <div className="mx-auto flex min-w-0 items-center gap-1 rounded-xl bg-surface2 p-1 text-sm">
        <nav className="flex min-w-0 gap-1 overflow-x-auto">
          {ALGOS.map((name) =>
            isReady(name) ? (
              <button
                key={name}
                onClick={() => sim.setAlgorithm(name)}
                aria-pressed={sim.algorithm === name}
                className={`whitespace-nowrap rounded-lg px-3 py-1 font-medium transition ${
                  sim.algorithm === name ? "bg-accent text-accent-fg shadow-sm" : "text-muted hover:text-fg"
                }`}
              >
                {name}
              </button>
            ) : (
              <button
                key={name}
                disabled
                title="Coming soon"
                className="flex cursor-not-allowed items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1 text-muted opacity-70"
              >
                {name}
                <span className="hidden rounded bg-line px-1 text-[9px] uppercase md:inline">soon</span>
              </button>
            ),
          )}
        </nav>
        <OtherMenu sim={sim} />
      </div>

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
