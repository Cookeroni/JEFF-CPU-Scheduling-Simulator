import type { Sim } from "../lib/useSimulation";

export default function Metrics({ sim }: { sim: Sim }) {
  const { metrics: m, finished } = sim;
  const cards = [
    ["Avg waiting time", m.avgWait.toFixed(2)],
    ["Avg turnaround time", m.avgTurnaround.toFixed(2)],
    ["CPU utilization", `${m.utilization.toFixed(0)}%`],
    ["Throughput", `${m.throughput.toFixed(2)} / unit`],
  ];
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(([name, value]) => (
          <div key={name} className="rounded-xl border border-line bg-surface2 p-4">
            <div className="text-xs text-muted">{name}</div>
            <div className="mt-1 font-mono text-2xl font-semibold">{finished ? value : "—"}</div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">
        {finished ? "Final results for this run." : "Results appear when the simulation reaches the end."}
      </p>
    </div>
  );
}
