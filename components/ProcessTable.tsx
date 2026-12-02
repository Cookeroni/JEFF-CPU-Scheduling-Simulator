import type { Sim } from "../lib/useSimulation";
import { LogoBadge } from "./AppLogo";

export default function ProcessTable({ sim }: { sim: Sim }) {
  const { snap, time, appOf, hoverPid, setHoverPid, removeProcess, finished, metrics } = sim;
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
    "Finish",
    "Waiting",
    "Turnaround",
    "",
  ];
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
      {finished && (
        <p className="mt-3 text-sm">
          Average waiting time: <b>{metrics.avgWait.toFixed(2)}</b> &nbsp;|&nbsp; Average turnaround time:{" "}
          <b>{metrics.avgTurnaround.toFixed(2)}</b>
        </p>
      )}
    </div>
  );
}
