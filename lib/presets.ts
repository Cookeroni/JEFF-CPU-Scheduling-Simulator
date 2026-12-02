import type { Process } from "./fcfs";

export type Preset = { id: string; name: string; blurb: string; processes: Process[] };

const P = (n: number, app: string, arrival: number, burst: number): Process => ({
  pid: `P${n}`,
  app,
  arrival,
  burst,
});

export const PRESETS: Preset[] = [
  {
    id: "classic",
    name: "Classic example",
    blurb: "Staggered arrivals, mixed bursts",
    processes: [P(1, "Spotify", 0, 5), P(2, "Google Chrome", 1, 3), P(3, "Discord", 2, 8), P(4, "Netflix", 3, 6)],
  },
  {
    id: "convoy",
    name: "Convoy effect",
    blurb: "One long job blocks the short ones",
    processes: [P(1, "Netflix", 0, 12), P(2, "Spotify", 1, 2), P(3, "Discord", 2, 1), P(4, "Telegram", 3, 2)],
  },
  {
    id: "idle",
    name: "CPU idle gaps",
    blurb: "Nothing is ready between arrivals",
    processes: [P(1, "Zoom", 0, 2), P(2, "YouTube", 6, 3), P(3, "WhatsApp", 14, 2)],
  },
  {
    id: "together",
    name: "All arrive at once",
    blurb: "Ties go to whoever was added first",
    processes: [P(1, "Figma", 0, 4), P(2, "Twitch", 0, 2), P(3, "Dropbox", 0, 6), P(4, "Firefox", 0, 3)],
  },
];
