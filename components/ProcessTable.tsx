import { useState } from "react";
import { Download, Pencil, Trash2 } from "lucide-react";
import { isPriorityAlgorithm } from "../lib/useSimulation";
import type { Sim } from "../lib/useSimulation";
import { validateArrival, validateBurst, validatePriority, type FieldResult } from "../lib/validation";
import { downloadCsv, resultsToCsv } from "../lib/exportCsv";
import { LogoBadge } from "./AppLogo";

const cellInput =
  "w-16 rounded-lg border border-line bg-surface px-2 py-1 text-center text-sm font-normal outline-none focus:border-accent";
const cellInputError = "border-red-500 focus:border-red-500";
const iconBtn = "inline-grid size-8 place-items-center rounded-lg transition";
const cellError = "mx-auto mt-1 block max-w-[9rem] text-xs font-normal text-red-500";

export default function ProcessTable({ sim }: { sim: Sim }) {
  const { snap, time, appOf, hoverPid, setHoverPid, removeProcess, finished, metrics, results, algorithm } = sim;
  // const showPriority = sim.algorithm === "Priority";
  const showPriority = isPriorityAlgorithm(sim.algorithm);
  const priorityOf = Object.fromEntries(sim.processes.map((p) => [p.pid, p.priority]));

  // Which row is being edited, plus what the user has typed so far. The draft remembers the process
  // list it was opened on, so if the list changes (preset, clear, add, remove) the edit closes by itself.
  const [edit, setEdit] = useState<{
    pid: string;
    list: Sim["processes"];
    arrival: string;
    burst: string;
    priority: string;
  } | null>(null);
  const active = edit && edit.list === sim.processes ? edit : null;
  const arrival = active ? validateArrival(active.arrival) : null;
  const burst = active ? validateBurst(active.burst) : null;
  const priority = active && showPriority ? validatePriority(active.priority) : null; // only checked when the column is shown
  const canSave = !!arrival?.ok && !!burst?.ok && (!showPriority || !!priority?.ok);

  const startEdit = (pid: string) => {
    const p = sim.processes.find((x) => x.pid === pid);
    if (!p) return;
    setEdit({ pid, list: sim.processes, arrival: String(p.arrival), burst: String(p.burst), priority: String(p.priority) });
  };
  const cancelEdit = () => setEdit(null);
  const saveEdit = () => {
    if (!active || !arrival?.ok || !burst?.ok || (showPriority && !priority?.ok)) return;
    const ok = sim.updateProcess(active.pid, {
      arrival: arrival.value,
      burst: burst.value,
      priority: showPriority && priority?.ok ? priority.value : undefined, // keep the current priority when the column is hidden
    });
    if (ok) setEdit(null);
  };
  const editKeys = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") saveEdit();
    if (e.key === "Escape") cancelEdit();
  };
  const editField = (
    label: string,
    key: "arrival" | "burst" | "priority",
    result: FieldResult | null,
    pid: string,
    autoFocus = false,
  ) => (
    <>
      <input
        type="text"
        inputMode="numeric"
        aria-label={`${label} for ${pid}`}
        aria-invalid={result ? !result.ok : false}
        autoFocus={autoFocus}
        className={`${cellInput} ${result && !result.ok ? cellInputError : ""}`}
        value={active![key]}
        onChange={(e) => setEdit({ ...active!, [key]: e.target.value })}
        onKeyDown={editKeys}
      />
      {result && !result.ok && (
        <span role="alert" className={cellError}>
          {result.error}
        </span>
      )}
    </>
  );
  const HEAD = [
    "Application (PID)",
    "Arrival",
    "Burst",
    ...(showPriority ? ["Priority"] : []),
    "Status",
    "Remaining",
    "Start",
    "Completion",
    "Waiting",
    "Turnaround",
    "Response",
    "",
  ];

  // Bonus: Export Results (CSV). Only enabled once the run reaches the end,
  // so the file always matches what is on screen.
  const exportCsv = () => {
    const csv = resultsToCsv(results, algorithm, {
      priorityOf: showPriority ? priorityOf : undefined,
      quantum: algorithm === "Round Robin" ? sim.quantum : undefined,
    });
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    downloadCsv(csv, `JEFF-${algorithm.replace(/\s+/g, "-")}-results-${stamp}.csv`);
  };

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-center text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
              {HEAD.map((h) => (
                <th key={h} className="p-2 font-medium first:text-left">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {snap.length === 0 && (
              <tr>
                <td colSpan={HEAD.length} className="p-8 text-muted">
                  No processes yet. Tap an app in the sidebar to add one.
                </td>
              </tr>
            )}
            {snap.map((p) => {
              const done = p.status === "DONE";
              const editing = active?.pid === p.pid;
              return (
                <tr
                  key={p.pid}
                  onMouseEnter={() => setHoverPid(p.pid)}
                  onMouseLeave={() => setHoverPid(null)}
                  className={`border-b border-line transition-colors ${hoverPid === p.pid || editing ? "bg-surface2" : ""} ${
                    p.status === "RUNNING" ? "font-semibold" : ""
                  }`}
                >
                  <td className="p-2 text-left font-semibold">
                    <span className="inline-flex items-center gap-2">
                      <LogoBadge app={appOf[p.pid]} />
                      {appOf[p.pid].name} ({p.pid})
                    </span>
                  </td>
                  <td className="align-top pt-2">{editing ? editField("Arrival time", "arrival", arrival, p.pid, true) : p.arrival}</td>
                  <td className="align-top pt-2">{editing ? editField("Burst time", "burst", burst, p.pid) : p.burst}</td>
                  {showPriority && (
                    <td className="align-top pt-2">{editing ? editField("Priority", "priority", priority, p.pid) : priorityOf[p.pid]}</td>
                  )}
                  <td>{p.status.replace("_", " ")}</td>
                  <td>{p.status === "NOT_ARRIVED" ? "-" : p.remaining}</td>
                  <td>{time >= p.start ? p.start : "-"}</td>
                  <td>{done ? p.finish : "-"}</td>
                  <td>{done ? p.waiting : "-"}</td>
                  <td>{done ? p.turnaround : "-"}</td>
                  {/* Known as soon as the process first gets the CPU: Start - Arrival */}
                  <td>{time >= p.start ? p.start - p.arrival : "-"}</td>
                  <td className="whitespace-nowrap px-2">
                    {editing ? (
                      <>
                        <button
                          onClick={saveEdit}
                          disabled={!canSave}
                          className="mr-3 rounded-md bg-accent px-2 py-0.5 text-xs font-semibold text-accent-fg transition hover:brightness-95 disabled:opacity-40"
                        >
                          save
                        </button>
                        <button className="text-muted underline" onClick={cancelEdit}>
                          cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => startEdit(p.pid)}
                          aria-label={`Edit ${p.pid}`}
                          title="Edit"
                          className={`${iconBtn} text-muted hover:bg-line/60 hover:text-fg`}
                        >
                          <Pencil className="size-4" />
                        </button>
                        <button
                          onClick={() => removeProcess(p.pid)}
                          aria-label={`Remove ${p.pid}`}
                          title="Remove"
                          className={`${iconBtn} text-red-500 hover:bg-red-500/10`}
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        {finished ? (
          <p className="text-sm">
            Average waiting time: <b>{metrics.avgWait.toFixed(2)}</b> &nbsp;|&nbsp; Average turnaround time:{" "}
            <b>{metrics.avgTurnaround.toFixed(2)}</b> &nbsp;|&nbsp; Average response time:{" "}
            <b>{metrics.avgResponse.toFixed(2)}</b>
          </p>
        ) : (
          <p className="text-xs text-muted">Run the simulation to the end to see averages and export results.</p>
        )}
        <button
          onClick={exportCsv}
          disabled={!finished || results.length === 0}
          title={finished ? "Download the results table as a CSV file" : "Available when the simulation finishes"}
          className="flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm transition hover:bg-surface2 disabled:opacity-40 disabled:hover:bg-transparent"
        >
          <Download className="size-4" /> Export CSV
        </button>
      </div>
    </div>
  );
}
