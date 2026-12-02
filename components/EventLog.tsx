import type { Sim } from "../lib/useSimulation";

export default function EventLog({ sim }: { sim: Sim }) {
  const items = [...sim.events].reverse(); // newest first
  return (
    <ul className="max-h-72 space-y-1.5 overflow-y-auto text-sm">
      {items.length === 0 && <li className="text-muted">Nothing has happened yet. Press play.</li>}
      {items.map((e, i) => (
        <li key={i}>
          <b className="font-mono">t={e.time}</b> <span className="text-muted">·</span> {e.text}
        </li>
      ))}
    </ul>
  );
}
