"use client";

import { useEffect, useRef, useState } from "react";
import type { ProcessSnapshot } from "../lib/fcfs";
import type { AppInfo } from "../lib/apps";
import AppLogo from "./AppLogo";

/* ---------- Scene geometry (px) ---------- */
const TW = 110; // taxi width at scale 1
const TH = 98; // taxi + logo bubble height at scale 1
const BUBBLE = 44; // logo bubble width at scale 1
const H = 250; // stage height
const BASE = 200; // y of the road line (wheels sit on it)
const GAP = 12; // gap between zones
const PAD = 14; // inner padding of a zone

type ZoneKey = "arrivals" | "taxiway" | "gate" | "departed";
type Zone = {
  key: ZoneKey;
  title: string;
  hint: string;
  min: number; // width when empty
  weight: number; // share of leftover space
  scale: number; // taxi size in this zone (mini taxis in Arrivals / Departed)
  anchor: "left" | "right" | "center";
};

const ZONES: Zone[] = [
  { key: "arrivals", title: "Arrivals", hint: "not arrived yet", min: 104, weight: 1.2, scale: 0.62, anchor: "right" },
  { key: "taxiway", title: "Taxiway", hint: "ready queue", min: 130, weight: 2.6, scale: 1, anchor: "right" },
  { key: "gate", title: "Gate", hint: "CPU", min: 190, weight: 1.6, scale: 1.3, anchor: "center" },
  { key: "departed", title: "Departed", hint: "finished", min: 104, weight: 1.2, scale: 0.62, anchor: "left" },
];

const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);

/** Option 1: zones grow and shrink with the traffic inside them. */
function zoneWidths(W: number, counts: number[]): number[] {
  const avail = Math.max(0, W - GAP * 3);
  const mins = ZONES.map((z) => z.min);
  if (avail <= sum(mins)) return mins.map((m) => (m / sum(mins)) * avail); // very narrow screen

  // how wide each zone would like to be so its taxis don't overlap
  const need = ZONES.map((z, i) => {
    if (counts[i] === 0) return z.min;
    const tw = TW * z.scale;
    return Math.max(z.min, PAD * 2 + tw + (counts[i] - 1) * (tw + 14 * z.scale));
  });
  const want = need.map((x, i) => x - mins[i]);
  const extra = avail - sum(mins);

  if (extra >= sum(want)) {
    // everyone gets what they need; share what's left by weight
    const left = extra - sum(want);
    const wsum = sum(ZONES.map((z) => z.weight));
    return need.map((x, i) => x + (left * ZONES[i].weight) / wsum);
  }
  // not enough room: share it in proportion to who needs more (taxis will overlap)
  return mins.map((m, i) => m + (want[i] / sum(want)) * extra);
}

/** Option 2 + 3: natural spacing, then a traffic jam (overlap), then shrink as a last resort. */
function rowLayout(n: number, A: number, b: number) {
  const tw = TW * b;
  const natural = tw + 14 * b;
  const minStep = BUBBLE * b * 0.95; // keeps neighbouring logo bubbles from touching
  if (n <= 1 || tw + (n - 1) * natural <= A) return { s: b, step: natural };
  if (tw + (n - 1) * minStep <= A) return { s: b, step: (A - tw) / (n - 1) };
  const s = Math.min(b, Math.max(0.35, A / (TW + (n - 1) * BUBBLE * 0.95)));
  return { s, step: BUBBLE * 0.95 * s };
}

/* ---------- One taxi (logo bubble above, PID on the door) ---------- */
function TaxiBody({ pid, app }: { pid: string; app: AppInfo }) {
  return (
    <div className="flex flex-col items-center" style={{ width: TW, height: TH }}>
      <div
        className="relative mb-2 flex h-11 w-11 items-center justify-center rounded-full border-2 bg-white shadow"
        style={{ borderColor: app.color }}
      >
        <AppLogo app={app} className="h-6 w-6" />
        <span
          className="absolute -bottom-[7px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b-2 border-r-2 bg-white"
          style={{ borderColor: app.color }}
        />
      </div>
      <svg viewBox="0 0 120 50" width="110" height="46">
        <rect x="50" y="2" width="20" height="7" rx="2" fill={app.color} />
        <path d="M28 24 L38 10 H82 L94 24 Z" fill="#FACC15" stroke="#1f2937" strokeWidth="1.5" />
        <path d="M33 22 L41 12.5 H58 V22 Z" fill="#bae6fd" />
        <path d="M62 12.5 H80 L88 22 H62 Z" fill="#bae6fd" />
        <rect x="6" y="22" width="108" height="18" rx="6" fill="#FACC15" stroke="#1f2937" strokeWidth="1.5" />
        <rect x="12" y="35" width="96" height="3" fill={app.color} />
        <text x="60" y="32" textAnchor="middle" fontSize="9" fontWeight="700" fill="#111827">
          {pid}
        </text>
        <rect x="108" y="25" width="5" height="4" rx="1" fill="#fff" />
        <rect x="7" y="25" width="5" height="4" rx="1" fill="#ef4444" />
        <circle cx="30" cy="41" r="8" fill="#111827" />
        <circle cx="30" cy="41" r="3" fill="#9ca3af" />
        <circle cx="90" cy="41" r="8" fill="#111827" />
        <circle cx="90" cy="41" r="3" fill="#9ca3af" />
      </svg>
    </div>
  );
}

/* ---------- The whole lane ---------- */
type Props = {
  snap: ProcessSnapshot[];
  algorithm: string; // shown in the header
  readyQueue: string[]; // pids in the order they will be dispatched
  appOf: Record<string, AppInfo>;
  speedMs: number; // drive time follows the playback speed
  hoverPid: string | null;
  onHover: (pid: string | null) => void;
};

type Placed = { cx: number; s: number; z: number; badge?: string; dim?: boolean };

export default function TaxiLane({ snap, algorithm, readyQueue, appOf, speedMs, hoverPid, onHover }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const groups: Record<ZoneKey, ProcessSnapshot[]> = {
    arrivals: snap.filter((p) => p.status === "NOT_ARRIVED"),
    taxiway: snap
      .filter((p) => p.status === "READY")
      .sort((a, b) => readyQueue.indexOf(a.pid) - readyQueue.indexOf(b.pid)), // dispatch order, front first
    gate: snap.filter((p) => p.status === "RUNNING"),
    departed: snap.filter((p) => p.status === "DONE"),
  };
  const counts = ZONES.map((z) => groups[z.key].length);
  const widths = zoneWidths(W, counts);
  const lefts = widths.map((_, i) => sum(widths.slice(0, i)) + GAP * i);
  const running = groups.gate[0];
  const allDone = snap.length > 0 && groups.departed.length === snap.length;
  const progress = running ? ((running.burst - running.remaining) / running.burst) * 100 : 0;

  const dur = Math.round(Math.min(700, speedMs * 0.9));
  const ease = "cubic-bezier(.4,0,.2,1)";

  // work out where every taxi goes
  const placed: Record<string, Placed> = {};
  ZONES.forEach((z, zi) => {
    const items = groups[z.key];
    const n = items.length;
    const L = lefts[zi];
    const w = widths[zi];
    const { s, step } = rowLayout(n, w - PAD * 2, z.scale);
    items.forEach((p, i) => {
      const half = (TW * s) / 2;
      const cx =
        z.anchor === "center" ? L + w / 2 : z.anchor === "right" ? L + w - PAD - half - i * step : L + PAD + half + i * step;
      placed[p.pid] = {
        cx,
        s,
        z: z.anchor === "left" ? i : n - i, // the taxi in front overlaps the one behind
        badge: z.key === "arrivals" ? `t=${p.arrival}` : z.key === "taxiway" ? `#${i + 1}` : z.key === "departed" ? "✓" : undefined,
        dim: z.key === "departed",
      };
    });
  });

  const emptyText: Record<ZoneKey, string> = {
    arrivals: "none",
    taxiway: "empty",
    gate: allDone ? "all departed" : "gate free",
    departed: "none yet",
  };

  return (
    <section className="rounded-2xl border border-line bg-surface p-4">
      <h2 className="mb-3 font-semibold">
        ✈ Airport Taxi Lane <span className="text-xs font-normal text-muted">live {algorithm}</span>
      </h2>

      <div ref={ref} className="relative w-full" style={{ height: H }}>
        {/* zones */}
        {ZONES.map((z, i) => (
          <div
            key={z.key}
            className="lane-anim absolute top-0 rounded-xl bg-gray-700 text-white"
            style={{
              left: lefts[i],
              width: widths[i],
              height: H,
              transition: `left ${dur}ms ${ease}, width ${dur}ms ${ease}`,
              boxShadow: z.key === "gate" && running ? "0 0 0 2px #facc15" : undefined,
            }}
          >
            <div className="flex items-start justify-between gap-2 px-3 pt-3">
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold uppercase tracking-wide">{z.title}</div>
                {widths[i] >= 150 && <div className="truncate text-[11px] text-gray-300">{z.hint}</div>}
              </div>
              <span className="rounded-full bg-gray-900/60 px-2 py-0.5 text-xs tabular-nums">{counts[i]}</span>
            </div>

            {counts[i] === 0 && (
              <div className="absolute inset-x-0 text-center text-xs text-gray-400" style={{ top: BASE - 30 }}>
                {emptyText[z.key]}
              </div>
            )}

            <div className="absolute inset-x-3 border-t-4 border-dashed border-yellow-400/70" style={{ top: BASE }} />

            {z.key === "gate" && (
              <div className="absolute inset-x-3" style={{ top: BASE + 12 }}>
                <div className="truncate text-xs text-gray-200">
                  {running ? `Remaining ${running.remaining} / ${running.burst}` : "\u00A0"}
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded bg-gray-500">
                  <div
                    className="h-full transition-all duration-500"
                    style={{ width: `${progress}%`, background: running ? appOf[running.pid].color : undefined }}
                  />
                </div>
              </div>
            )}
          </div>
        ))}

        {/* taxis: one persistent element per process, so they can glide between zones */}
        {W > 0 &&
          snap.map((p) => {
            const t = placed[p.pid];
            if (!t) return null;
            const app = appOf[p.pid];
            const hovered = hoverPid === p.pid;
            return (
              <div
                key={p.pid}
                title={`${app.name} (${p.pid})`}
                onMouseEnter={() => onHover(p.pid)}
                onMouseLeave={() => onHover(null)}
                className="lane-anim absolute left-0 top-0"
                style={{
                  width: TW,
                  height: TH,
                  zIndex: t.z + 10,
                  transform: `translate(${t.cx - TW / 2}px, ${BASE - TH}px)`,
                  transition: `transform ${dur}ms ${ease}`,
                }}
              >
                <div
                  className="lane-anim lane-pop"
                  style={{
                    width: TW,
                    height: TH,
                    transformOrigin: "50% 100%",
                    transform: `scale(${t.s})`,
                    opacity: hoverPid && !hovered ? 0.4 : t.dim ? 0.75 : 1,
                    filter: hovered ? "drop-shadow(0 0 8px #facc15)" : "none",
                    transition: `transform ${dur}ms ${ease}, opacity 200ms, filter 200ms`,
                  }}
                >
                  <TaxiBody pid={p.pid} app={app} />
                </div>
                {t.badge && (
                  <span
                    className="lane-anim absolute rounded bg-gray-900 px-1 text-[10px] text-white ring-1 ring-white/40"
                    style={{
                      left: TW / 2 + (BUBBLE / 2) * t.s - 4,
                      top: TH * (1 - t.s) - 10,
                      transition: `left ${dur}ms ${ease}, top ${dur}ms ${ease}`,
                    }}
                  >
                    {t.badge}
                  </span>
                )}
              </div>
            );
          })}
      </div>
    </section>
  );
}
