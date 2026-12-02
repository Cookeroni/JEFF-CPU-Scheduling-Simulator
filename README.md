# JEFF — CPU Scheduling Simulator ("Ground Control")

**Operating Systems Final Project.** A web app that shows how a CPU scheduler decides which process runs next. Each process is an app (Spotify, Discord, Zoom…) shown as a taxi on an airport lane. The app animates the schedule step by step and builds a Gantt chart, a results table and averages.

> Platform: **Web Application** (Next.js + React + TypeScript + Tailwind CSS)

---

## Features

| Area | What it does |
| --- | --- |
| **Scheduling algorithms** | Working: **FCFS**, **SRTF** (preemptive), **Round Robin** (user-set time quantum), **Priority** (preemptive), and under **Other**: **LJF**, **HRRN** and **LRTF**. SJF is still marked *SOON* in the top bar. |
| **Processes** | 1 to 10 processes, each with a whole-number Arrival Time (≥ 0), Burst Time (≥ 1) and, for Priority, a Priority (≥ 1, lower number = higher priority). Add them one by one, generate random ones, or load a preset scenario. |
| **Input validation** | Empty, negative, decimal, non-numeric, zero-burst, zero-priority and zero-quantum inputs are rejected with a clear red message under the field. Nothing is silently "fixed", and the app never crashes on bad input. |
| **Gantt chart** | Shows which process ran in each time unit, including **Idle** CPU blocks when no process has arrived yet. |
| **Results table** | Arrival, Burst, Start, **Completion**, Waiting and Turnaround time for every process, plus averages rounded to **2 decimal places**. |
| **Step-by-step playback** | Play / pause, step forward and back, jump to the start or end, and 0.5× / 1× / 2× speed. |
| **Export CSV** *(bonus)* | Downloads the finished results table and averages as a `.csv` file that opens in Excel or Google Sheets. It includes the algorithm name, plus the Priority column or Time Quantum when those apply. |
| **Automated tests** | `npm test` checks the scheduling results, the validation rules and the CSV export. |

---

## Getting started

You need **Node.js 22.6 or newer** (check with `node -v`).

```bash
git clone https://github.com/Cookeroni/JEFF-CPU-Scheduling-Simulator.git
cd JEFF-CPU-Scheduling-Simulator
npm install
npm run dev
```

Then open **http://localhost:3000** in your browser.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the app for development (auto-reloads on save) |
| `npm run build` then `npm start` | Build and run the optimized production version |
| `npm test` | Run the automated tests |
| `npm run lint` | Check the code style |

---

## User guide

### 1. Launch the simulator
Run `npm run dev` (see above) and open http://localhost:3000, or open the deployed link if one is provided.

### 2. Configure processes (1 to 10)
In the left sidebar under **Add a process**:
1. Type the **Arrival time** (a whole number, 0 or more) and the **Burst time** (a whole number, 1 or more). With **Priority** selected, also type the **Priority** (1 or more; lower number = more important).
2. Tap an **app icon** to add a process with those times. Each new process gets the next ID (P1, P2, …).
3. Repeat up to **10 processes**. Remove one with **remove** in the Process Table.

If an input is invalid, the box turns red, a message explains what is wrong, and the app icons are disabled until you fix it:

| You type | Message |
| --- | --- |
| *(nothing)* | "Arrival time is required." |
| `abc` | "Arrival time must be a number." |
| `2.5` | "Arrival time must be a whole number." |
| `-2` | "Arrival time cannot be negative." |
| `0` as burst | "Burst time cannot be 0 (minimum is 1)." |
| `0` as priority | "Priority cannot be 0 (minimum is 1)." |
| `0` as time quantum | "Time quantum cannot be 0 (minimum is 1). Still using 4." |
| `15` as How many | "Number of processes must be at most 10." |

![Validation errors](docs/images/validation-errors.png)

Shortcuts: **Random processes** fills in 1 to 10 random processes. **Preset scenarios** load ready-made examples (Classic, Convoy effect, CPU idle gaps, All arrive at once). **Clear all** empties the list.

### 3. Select an algorithm and run
1. Choose the algorithm in the top bar: **FCFS**, **SRTF**, **Round Robin**, **Priority**, or **Other** (LJF, HRRN, LRTF). SRTF always runs the ready process with the shortest remaining burst and preempts the current process when a shorter one arrives.
   For **Round Robin**, set the **Time quantum** in the sidebar (a whole number, 1 or more).
2. Press **Play** in the bottom dock to animate, or use the step buttons to go one time unit at a time.
   Keyboard: **Space** = play/pause, **← / →** = step, **Home / End** = jump to start/end.
3. Change the speed with **0.5× / 1× / 2×**.

### 4. Interpret results, export and reset
- **Gantt Chart** tab: the timeline of the run, with idle CPU blocks.
- **Process Table** tab: Start, Completion, Waiting and Turnaround time per process, plus the average waiting and turnaround time (2 decimal places) once the run finishes.
- **Metrics** tab: averages, CPU utilization and throughput.
- **Event Log** tab: what happened at each time unit.
- **Export CSV**: when the run reaches the end, click **Export CSV** in the Process Table tab to download the results.
- **Reset**: the ⟲ button in the dock restarts the run from time 0. **Clear all** removes every process.

![Results table and Export CSV](docs/images/results-and-export.png)

### Formulas used
- **Completion Time (CT)**: the time unit when the process finishes.
- **Turnaround Time (TAT)** = Completion Time − Arrival Time
- **Waiting Time (WT)** = Turnaround Time − Burst Time
- **Averages** = sum ÷ number of processes, rounded to 2 decimal places.

---

## Project structure

```
app/            page layout (page.tsx is the main screen)
components/     UI: Sidebar (inputs), Gantt, ProcessTable, Metrics, EventLog, TaxiLane, Dock, TopBar
lib/
  fcfs.ts         FCFS scheduling engine (pure functions, no React)
  roundrobin.ts, prepriority.ts, srtf.ts, ljf.ts, hrrn.ts, lrtf.ts   the other scheduling engines
  timeline.ts     table status / event log for preemptive algorithms
  useSimulation.ts  all simulation state + playback controls
  validation.ts   input validation rules (shared by all forms)
  exportCsv.ts    builds and downloads the results CSV
  presets.ts      preset scenarios
  apps.ts         app names, logos and colors
tests/          automated tests (run with npm test)
docs/           extra documentation and screenshots
```

## Tech stack

- **Language:** TypeScript
- **Framework:** Next.js 16 (App Router) with React 19
- **Styling / visualization:** Tailwind CSS 4, a custom Gantt chart built with CSS, and Lucide icons
- **Testing:** Node.js built-in test runner (`node:test`)
- **Credits:** app logos from [Simple Icons](https://simpleicons.org) (CC0). Logos and trademarks belong to their owners.

## Team

| Member | Part |
| --- | --- |
| Caguin, Aaron Benedict | Round Robin, Preemptive Priority |
| Cerenio, Lance Geo | FCFS |
| Garrote, Reve Geormin | SRTF |
| Padal, Frenzter | Bonus Features & Docs: input validation, Export CSV, automated tests, README / user guide |
| Tan, Aleah Zoe | Priority Scheduling |
| Yuliongsiu, Rick Bryson | SJF |
