import { Download } from "lucide-react";
import type { Sim } from "../lib/useSimulation";
import { downloadCsv, resultsToCsv } from "../lib/exportCsv";
import { LogoBadge } from "./AppLogo";

export default function ProcessTable({ sim }: { sim: Sim }) {
  const { snap, time, appOf, hoverPid, setHoverPid, removeProcess, finished, metrics, results, algorithm } = sim;
  const showPriority = sim.algorithm === "Priority";
  const priorityOf = Object.fromEntries(sim.processes.map((p) => [p.pid, p.priority]));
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
              return (
                <tr
                  key={p.pid}
                  onMouseEnter={() => setHoverPid(p.pid)}
                  onMouseLeave={() => setHoverPid(null)}
                  className={`border-b border-line transition-colors ${hoverPid === p.pid ? "bg-surface2" : ""} ${
                    p.status === "RUNNING" ? "font-semibold" : ""
                  }`}
                >
                  <td className="p-2 text-left font-semibold">
                    <span className="inline-flex items-center gap-2">
                      <LogoBadge app={appOf[p.pid]} />
                      {appOf[p.pid].name} ({p.pid})
                    </span>
                  </td>
                  <td>{p.arrival}</td>
                  <td>{p.burst}</td>
                  {showPriority && <td>{priorityOf[p.pid]}</td>}
                  <td>{p.status.replace("_", " ")}</td>
                  <td>{p.status === "NOT_ARRIVED" ? "-" : p.remaining}</td>
                  <td>{time >= p.start ? p.start : "-"}</td>
                  <td>{done ? p.finish : "-"}</td>
                  <td>{done ? p.waiting : "-"}</td>
                  <td>{done ? p.turnaround : "-"}</td>
                  <td>
                    <button className="text-red-500 underline" onClick={() => removeProcess(p.pid)}>
                      remove
                    </button>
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
            <b>{metrics.avgTurnaround.toFixed(2)}</b>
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
