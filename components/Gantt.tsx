"use client";

import { useEffect, useRef } from "react";
import type { Segment } from "../lib/fcfs";
import { textOn, type AppInfo } from "../lib/apps";
import AppLogo from "./AppLogo";

const UNIT = 44; // pixels per time unit
const PAD = 14; // left padding so the "0" label isn't clipped

type Props = {
  segments: Segment[];
  time: number; // current simulation time
  appOf: Record<string, AppInfo>; // pid -> application
  hoverPid?: string | null; // highlight this process, dim the rest
  onHover?: (pid: string | null) => void;
};

export default function Gantt({ segments, time, appOf, hoverPid, onHover }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  // Only draw what has happened so far; clip the block that is still running
  const visible = segments
    .filter((s) => s.start < time)
    .map((s) => ({ ...s, end: Math.min(s.end, time) }));

  // Keep the newest part of the chart in view
  useEffect(() => {
    if (ref.current) ref.current.scrollLeft = ref.current.scrollWidth;
  }, [time]);

  return (
    <div ref={ref} className="overflow-x-auto rounded-xl border border-line p-2">
      <div className="relative h-[76px]" style={{ width: Math.max(time, 1) * UNIT + PAD * 2 }}>
        {visible.map((s, i) => {
          const app = s.pid ? appOf[s.pid] : undefined;
          const bg = app ? app.color : "#d1d5db"; // bar color = logo color
          const fg = textOn(bg);
          return (
            <div
              key={i}
              title={app ? `${app.name} (${s.pid})` : "Idle"}
              className="absolute top-0 flex h-12 flex-col transition-opacity items-center justify-center gap-0.5 border border-black/60 text-xs font-semibold"
              onMouseEnter={() => onHover?.(s.pid)}
              onMouseLeave={() => onHover?.(null)}
              style={{
                left: PAD + s.start * UNIT,
                width: (s.end - s.start) * UNIT,
                background: bg,
                color: fg,
                opacity: hoverPid && s.pid !== hoverPid ? 0.35 : 1,
              }}
            >
              {app && <AppLogo app={app} fill={fg} className="h-4 w-4" />}
              <span>{s.pid ?? "Idle"}</span>
            </div>
          );
        })}

        {Array.from({ length: time + 1 }, (_, i) => (
          <div
            key={i}
            className="absolute top-[3.25rem] text-xs"
            style={{ left: PAD + i * UNIT, transform: "translateX(-50%)" }}
          >
            {i}
          </div>
        ))}
      </div>
    </div>
  );
}
