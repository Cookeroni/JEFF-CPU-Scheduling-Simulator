// lib/exportCsv.ts
// Bonus feature: Export Results to CSV (Frenzter Padal — Bonus Features & Docs).
// resultsToCsv() is pure (easy to test); downloadCsv() is the small browser-only part.

import type { ProcessResult } from "./fcfs";

/** Quote a cell only when it needs it (commas, quotes or line breaks), per RFC 4180. */
export function csvCell(value: string | number): string {
  const s = String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const round2 = (n: number) => n.toFixed(2);

/** Extra details some algorithms need in the file. */
export type CsvOptions = {
  priorityOf?: Record<string, number>; // adds a Priority column (Priority scheduling)
  quantum?: number; // adds a "Time Quantum" line (Round Robin)
};

/**
 * Build the results table as CSV text:
 *   - the algorithm name (and time quantum for Round Robin) at the top
 *   - one row per process, ordered by PID number (P1, P2, ... P10)
 *   - a blank line, then the averages (turnaround, waiting, response) rounded to 2 decimal places
 */
export function resultsToCsv(results: ProcessResult[], algorithm = "FCFS", options: CsvOptions = {}): string {
  const { priorityOf, quantum } = options;
  const pidNum = (pid: string) => parseInt(pid.replace(/\D/g, ""), 10) || 0;
  const rows = [...results].sort((a, b) => pidNum(a.pid) - pidNum(b.pid));

  const withPriority = priorityOf !== undefined;
  const lines: (string | number)[][] = [
    ["Algorithm", algorithm],
    ...(quantum !== undefined ? [["Time Quantum", quantum]] : []),
    [],
    [
      "PID", "Application", "Arrival Time", "Burst Time",
      ...(withPriority ? ["Priority"] : []),
      "Start Time", "Completion Time", "Turnaround Time", "Waiting Time", "Response Time",
    ],
    ...rows.map((r) => [
      r.pid, r.app, r.arrival, r.burst,
      ...(withPriority ? [priorityOf[r.pid] ?? ""] : []),
      r.start, r.finish, r.turnaround, r.waiting, r.start - r.arrival,
    ]),
  ];

  const n = rows.length;
  const avg = (k: "turnaround" | "waiting") => (n ? rows.reduce((s, r) => s + r[k], 0) / n : 0);
  const avgResponse = n ? rows.reduce((s, r) => s + (r.start - r.arrival), 0) / n : 0; // Response = Start - Arrival
  lines.push(
    [],
    ["Average Turnaround Time", round2(avg("turnaround"))],
    ["Average Waiting Time", round2(avg("waiting"))],
    ["Average Response Time", round2(avgResponse)],
  );

  // CRLF line endings so Excel and Google Sheets both open it cleanly.
  return lines.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

/** Trigger a file download in the browser (no server needed). */
export function downloadCsv(csv: string, filename: string) {
  // The BOM (﻿) makes Excel read the file as UTF-8.
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
