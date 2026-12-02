# My Part: Bonus Features & Docs

**Member:** Padal, Frenzter (23102863)
**Role:** Bonus Features & Docs
**Branch:** `frenzter/validation-export-docs`

This is my study guide for the oral defense. It covers what I added, where it is in the code, how it works, and how to answer the questions I'm likely to get.

---

## Summary (say this first)

> "My part is the features that every algorithm shares, plus the documentation. I built the **input validation** so bad input is rejected with clear error messages instead of crashing or being silently changed. I added the **Export CSV** bonus feature that downloads the results table. I wrote **automated tests** that prove the scheduler, validation and export give the right answers. I also wrote the **README and user guide**."

| # | What | Requirement it covers | Main files |
| - | --- | --- | --- |
| 1 | Input validation with error messages | Core: "Input validation rejects empty, negative, non-numeric, and zero burst time inputs with clear error messages without crashing" | `lib/validation.ts`, `components/Sidebar.tsx`, `lib/useSimulation.ts` |
| 2 | Export results to CSV | Bonus: "Export Results (PDF/CSV/Image)" (+1 to 2 pts) | `lib/exportCsv.ts`, `components/ProcessTable.tsx` |
| 3 | Automated tests (`npm test`) | Testing / QA, and proof that the outputs are correct | `tests/*.test.ts`, `package.json`, `tsconfig.json` |
| 4 | README + user guide + screenshots | Dec 10 submission needs README.md; PDF section 6 needs a user guide and screenshots | `README.md`, `docs/images/` |

---

## Update: merged with Aaron's algorithms (Round Robin, Priority, LJF, HRRN, LRTF)

While my branch was waiting, Aaron's PR was merged into the team repo. He changed the same two files I did (`Sidebar.tsx` and `ProcessTable.tsx`), so Git reported **merge conflicts**. I merged the team's `main` into my branch and resolved them, keeping **both** sets of changes:

| File | Aaron added | What I did in the merge |
| --- | --- | --- |
| `components/Sidebar.tsx` | A **Priority** input (when Priority is selected) and a **Time quantum** input (when Round Robin is selected). Both still silently clamped bad values. | Kept his inputs and gave them the same validation as Arrival and Burst. Priority `0` shows "Priority cannot be 0 (minimum is 1)" and blocks adding. Quantum `0` or `-3` shows an error **and keeps using the last valid quantum**, so the Gantt chart never breaks. |
| `components/ProcessTable.tsx` | A **Priority** column when Priority is selected. | Kept his column, renamed Finish to **Completion**, and kept the **Export CSV** button. |
| `lib/useSimulation.ts` | Algorithm switching, priority on every process. | The safety net now also checks priority: `isValidProcessInput(arrival, burst, priority)`. |
| `lib/exportCsv.ts` | (none) | The CSV now uses the **selected algorithm** (for example `Algorithm,Round Robin`) instead of always "FCFS". It adds a **Priority** column for Priority runs and a **Time Quantum** line for Round Robin. The filename includes the algorithm, like `JEFF-Round-Robin-results-….csv`. |
| `lib/validation.ts` | (none) | Added `validateQuantum` (whole number, at least 1). |

Tests went from 18 to **20**: a quantum test and a Priority/Round Robin CSV test.

**If asked "what is a merge conflict and how did you fix it?":**
> "Two people edited the same lines of the same file, so Git can't decide automatically which version to keep. I merged the latest main into my branch, opened each conflicting file, and combined the changes by hand: Aaron's new Priority and Quantum inputs, plus my validation on top of them. Then I re-ran the tests, the build and a browser check before pushing, so the Pull Request has no conflicts."

---

## 1. Input validation

### The problem before
The input boxes were `type="number"` and the code **silently changed** bad values:
- `-5` became `0`, and `abc` or an empty box became `0` (arrival) or `1` (burst).
- The user never saw an error, so the spec's rule of rejecting input **with clear error messages** wasn't met.

### What I changed
**`lib/validation.ts` (new file).** All the rules live in one place, as pure functions with no React. That means:
- every form uses the same rules and the same wording, and
- teammates adding Priority can reuse `validatePriority()` straight away.

Main function: `validateWholeNumber(raw, label, min, max?)`. It takes the **raw text** the user typed and checks, in this order (the first failure wins):

| Step | Check | Example input | Message |
| - | --- | --- | --- |
| 1 | Empty? | `""` | "Arrival time is required." |
| 2 | Is it a number at all? (regex) | `abc`, `5a`, `1e3` | "… must be a number." |
| 3 | Whole number? | `2.5` | "… must be a whole number." |
| 4 | Below the minimum? | `-2` / `0` | "… cannot be negative." / "Burst time cannot be 0 (minimum is 1)." |
| 5 | Above the maximum? | `15` processes | "Number of processes must be at most 10." |

It returns either `{ ok: true, value }` or `{ ok: false, error }`. The UI just shows the error, or uses the value.

The limits from the spec are in one object, `LIMITS`:

```ts
minProcesses: 1, maxProcesses: 10, minArrival: 0, minBurst: 1, minPriority: 1
```

There are ready-made helpers so the wording is always the same: `validateArrival`, `validateBurst`, `validatePriority` and `validateProcessCount`.

**`components/Sidebar.tsx` (the input form).**
- The boxes now keep the **raw text** (`arrivalText`, `burstText`, `countText`) instead of a number. That's how we can tell that `abc` was typed and show an error, instead of the browser quietly turning it into an empty value.
- I switched to `type="text"` with `inputMode="numeric"`, so phones still show a number keypad.
- When a field is invalid, its border turns **red**, the message appears under it (with `role="alert"` so screen readers read it out), and the **app icons are disabled** so the process can't be added.
- The **Generate** button is disabled when "How many" is not 1 to 10.

**`lib/useSimulation.ts` (two lines).** A **safety net** in `addProcess`:

```ts
if (!isValidProcessInput(arrival, burst)) return;
```

Even if a future form forgets to validate, bad numbers can never reach the scheduler. This is called "defense in depth."

### Why it can't crash
Nothing is converted into a number until the text has passed the checks. Invalid text never reaches the scheduling engine, so there's nothing to crash on.

---

## 2. Bonus: Export CSV

**`lib/exportCsv.ts` (new file)** has two parts:

1. **`resultsToCsv(results, algorithm)`**, a pure function that builds the CSV text:
   - an `Algorithm,FCFS` line at the top (useful once SJF, SRTF and others exist),
   - the header: `PID, Application, Arrival Time, Burst Time, Start Time, Completion Time, Turnaround Time, Waiting Time`,
   - one row per process, sorted by **PID number** (so P2 comes before P10; a plain text sort would put P10 first),
   - the **Average Turnaround Time** and **Average Waiting Time**, rounded to **2 decimals** with `toFixed(2)`.
   - `csvCell()` wraps a value in quotes if it contains a comma or a quote, following the CSV standard (RFC 4180). That keeps a value like `a,b` from splitting into two columns.
2. **`downloadCsv(csv, filename)`**, the browser part. It wraps the text in a `Blob`, makes a temporary download link and clicks it. Everything happens in the browser, with no server. It adds a UTF-8 "BOM" so Excel reads the file correctly.

**`components/ProcessTable.tsx`.**
- Added the **Export CSV** button under the table. It's **disabled until the run reaches the end**, so the file always matches what's on screen.
- The file is named like `JEFF-FCFS-results-2026-12-02-15-02-53.csv` (date and time).
- I also renamed the **"Finish"** column to **"Completion"** so it matches the wording in the spec and the CSV.

Example output (Classic preset):

```
Algorithm,FCFS

PID,Application,Arrival Time,Burst Time,Start Time,Completion Time,Turnaround Time,Waiting Time
P1,Spotify,0,5,0,5,5,0
P2,Google Chrome,1,3,5,8,7,4
P3,Discord,2,8,8,16,14,6
P4,Netflix,3,6,16,22,19,13

Average Turnaround Time,11.25
Average Waiting Time,5.75
```

---

## 3. Automated tests

Run with **`npm test`**. This uses Node's **built-in** test runner (`node:test`), so **no new packages** were installed. It needs Node 22.6 or newer.

| File | What it proves |
| --- | --- |
| `tests/fcfs.test.ts` | FCFS order, completion, TAT and WT for the Classic example; **ties go to the lower process number**; **idle blocks** appear in gaps and at the start; 1 process and 10 processes both work; averages round to 2 decimals (1.666… → 1.67). |
| `tests/validation.test.ts` | Every rejection rule: empty, non-numeric, decimal, negative, zero burst, zero priority, process count 1 to 10, plus the safety net. |
| `tests/exportCsv.test.ts` | Exact CSV content, P2-before-P10 ordering, comma/quote escaping, and an empty run. |

Result: **20 tests, all passing** (18 at first, plus 2 more after the merge).

Two small config lines made this possible:
- `package.json` got the `"test"` script.
- `tsconfig.json` got `"allowImportingTsExtensions": true`, because Node needs imports written as `../lib/fcfs.ts` (with `.ts`), and this setting tells TypeScript that's allowed.

**Teammates:** to test your algorithm, copy `tests/fcfs.test.ts` and change the import to your function.

Hand-check of the Classic example (useful if they ask you to compute it on the board):

| PID | AT | BT | Start | CT | TAT = CT − AT | WT = TAT − BT |
| - | - | - | - | - | - | - |
| P1 | 0 | 5 | 0 | 5 | 5 | 0 |
| P2 | 1 | 3 | 5 | 8 | 7 | 4 |
| P3 | 2 | 8 | 8 | 16 | 14 | 6 |
| P4 | 3 | 6 | 16 | 22 | 19 | 13 |
| **Avg** | | | | | **11.25** | **5.75** |

---

## 4. README and user guide

I replaced the default Next.js README with:
- the features list, install and run steps, and every `npm` command,
- the **step-by-step user guide** in the same four steps as section 6 of our PDF (Launch → Configure → Select & Run → Interpret & Reset),
- a table of the exact validation messages,
- the formulas (CT, TAT, WT, averages), the project structure, the tech stack and credits, and the team table.

Screenshots are in `docs/images/` and can be pasted into the PDF:
- `validation-errors.png`: Screenshot 1, "Input Screen & Validation Error Handling"
- `results-and-export.png`: Screenshot 2, "Simulation Output (Results Table)"

---

## How I checked it all works

- `npm test`: 20/20 passing
- `npm run build`: production build succeeds, TypeScript has no errors
- I opened the built app in a real browser and typed `-2`, `0`, `15`, `abc`, `2.5` and an empty box. Each showed the right message and the add buttons were disabled. With valid input, I ran it to the end, clicked Export CSV, and the downloaded file matched the table.

Note: `npm run lint` reports **one error that was already there before my changes**, in the playback code (`lib/useSimulation.ts`, line 55, `setPlaying(false)` inside an effect). It doesn't break anything. It's in shared playback code, so the owner should decide how to fix it.

---

## Likely defense questions and answers

**Q: Why not just use `<input type="number" min="0">`?**
A: The browser doesn't stop you from typing `-5` or `2.5` in a number box. And when you type letters, it reports an empty value, so we can't tell "empty" from "abc". Keeping the raw text lets us show the exact reason for each error.

**Q: Where does validation happen?**
A: In two places. The form (`Sidebar.tsx`) shows the message and blocks the button. Then `addProcess` in `useSimulation.ts` checks again with `isValidProcessInput` as a safety net. The rules themselves are in one file, `lib/validation.ts`.

**Q: What happens with `1e3` or `0x10`?**
A: Both are rejected as "must be a number". The regex only allows plain digits with an optional decimal point, so scientific and hex notation don't sneak in.

**Q: Why is Export CSV disabled until the end?**
A: So the file always matches what the user sees on screen. Before the end, the table is still filling in.

**Q: Why sort by PID number in the CSV?**
A: A text sort puts "P10" before "P2". Sorting by the number keeps P1, P2, …, P10.

**Q: How are the averages rounded?**
A: Sum divided by the number of processes, then `toFixed(2)`. For example 1.666… becomes 1.67.

**Q: Did you add any libraries?**
A: No. Tests use Node's built-in `node:test`, and CSV download uses the browser's built-in `Blob` and `URL.createObjectURL`.

**Q: How would the export work for the other algorithms?**
A: `resultsToCsv(results, "SJF")` works with any algorithm that returns the same result shape (pid, app, arrival, burst, start, finish, waiting, turnaround). Only the algorithm name changes.

---

## Files changed (for the "Specific Contributions & Git Commits" column)

- **New:** `lib/validation.ts`, `lib/exportCsv.ts`, `tests/fcfs.test.ts`, `tests/validation.test.ts`, `tests/exportCsv.test.ts`, `docs/FRENZTER_CHANGES.md`, `docs/images/*.png`
- **Edited:** `components/Sidebar.tsx`, `components/ProcessTable.tsx`, `lib/useSimulation.ts` (2 lines), `package.json` (test script), `tsconfig.json` (1 line), `README.md`
- **Merge commit:** merged team `main` (Aaron's algorithms) and resolved the conflicts in `Sidebar.tsx` and `ProcessTable.tsx`

Suggested text for my row in the team doc:
> **Role:** Bonus Features & Docs. **Features:** Input Validation, Export CSV, Testing, User Guide. **Contributions:** `lib/validation.ts` (validation rules + error messages, wired into `Sidebar.tsx` and `useSimulation.ts`); `lib/exportCsv.ts` + Export CSV button (`ProcessTable.tsx`); 20 automated tests in `tests/` (`npm test`); README.md user guide and screenshots.
