"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, CircleHelp, Moon, PlaneTakeoff, Sun } from "lucide-react";
import { ALGORITHMS, OTHER_ALGORITHMS, PRIORITY_ALGORITHMS, type Algorithm, type Sim } from "../lib/useSimulation";

// Plain buttons. Priority and Other are dropdowns (see AlgorithmMenu below).
const ALGOS = ["FCFS", "SJF", "SRTF", "Round Robin"];
const SHORTCUTS = [
  ["Space", "Play / pause"],
  ["← →", "Step back / forward"],
  ["Home / End", "Jump to start / end"],
];

const iconBtn =
  "grid size-9 place-items-center rounded-lg text-muted transition hover:bg-surface2 hover:text-fg";

const GITHUB_URL = "https://github.com/Cookeroni/JEFF-CPU-Scheduling-Simulator";
 
/** GitHub mark from Simple Icons (CC0). lucide-react no longer ships brand logos. */
function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}  

function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  try {
    localStorage.setItem("theme", dark ? "dark" : "light");
  } catch {}
}

const isReady = (name: string): name is Algorithm => (ALGORITHMS as readonly string[]).includes(name);

/* ---------- dropdown used for "Priority" (two variants) and "Other" (extra-credit algorithms) ---------- */
type MenuOption = { id: Algorithm; name: string; hint?: string; chip?: string };

function AlgorithmMenu({
  sim,
  heading,
  options,
  renderLabel,
}: {
  sim: Sim;
  heading: string;
  options: MenuOption[];
  renderLabel: (active: MenuOption | undefined) => ReactNode; // what the button shows
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const active = options.find((a) => a.id === sim.algorithm);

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
    <div ref={ref} className="relative shrink-0 max-sm:static">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-1 font-medium transition ${
          active ? "bg-accent text-accent-fg shadow-sm" : "text-muted hover:text-fg"
        }`}
      >
        {renderLabel(active)}
        <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          role="menu"
          // phones: span the switcher row (wrapper is static there) so the panel can never be cut off
          className="absolute right-0 top-10 z-40 w-64 rounded-xl sm:w-72 border border-line bg-surface p-1 shadow-xl max-sm:inset-x-0 max-sm:top-full max-sm:mt-2 max-sm:w-auto"
        >
          <div className="px-2 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">{heading}</div>
          {options.map((a) => (
            <button
              key={a.id}
              role="menuitem"
              aria-current={sim.algorithm === a.id ? "true" : undefined}
              onClick={() => {
                sim.setAlgorithm(a.id);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left text-sm transition hover:bg-surface2 ${
                sim.algorithm === a.id ? "font-semibold" : ""
              }`}
            >
              <span>
                {a.name}
                {a.hint && <span className="block text-xs font-normal text-muted">{a.hint}</span>}
              </span>
              {a.chip && <span className="rounded bg-surface2 px-1.5 py-0.5 font-mono text-[11px] text-muted">{a.chip}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// "Priority": pick Non-preemptive or Preemptive. The button keeps the name and shows the chosen variant on wide screens.
const PRIORITY_OPTIONS: MenuOption[] = PRIORITY_ALGORITHMS;
// "Other": the extra-credit algorithms, shown with their short names
const OTHER_OPTIONS: MenuOption[] = OTHER_ALGORITHMS.map((a) => ({ ...a, chip: a.id }));

export default function TopBar({ sim }: { sim: Sim }) {
  const [helpOpen, setHelpOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-line bg-surface/80 px-4 backdrop-blur-md max-sm:h-auto max-sm:flex-wrap max-sm:gap-y-2 max-sm:py-2">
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
      <div className="mx-auto flex min-w-0 items-center gap-1 rounded-xl bg-surface2 p-1 text-sm relative max-sm:order-last max-sm:mx-0 max-sm:w-full">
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
        <AlgorithmMenu
          sim={sim}
          heading="Priority variant"
          options={PRIORITY_OPTIONS}
          renderLabel={(active) => (
            <>
              Priority
              {active && (
                <span className="hidden rounded bg-accent-fg/10 px-1.5 py-0.5 text-[11px] font-semibold xl:inline">{active.name}</span>
              )}
            </>
          )}
        />
        <AlgorithmMenu sim={sim} heading="Other algorithms" options={OTHER_OPTIONS} renderLabel={(active) => active?.id ?? "Other"} />
      </div>

      <div className="relative flex items-center gap-1 max-sm:ml-auto">
        <button className={iconBtn} aria-label="Help and shortcuts" onClick={() => setHelpOpen((o) => !o)}>
          <CircleHelp className="size-5" />
        </button>
        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={iconBtn}
          aria-label="View the project on GitHub (opens in a new tab)"
          title="GitHub repository"
        >
          <GitHubIcon className="size-5" />
        </a>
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
