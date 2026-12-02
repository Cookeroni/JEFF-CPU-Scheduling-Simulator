// lib/validation.ts
// Input validation for the simulator (Frenzter Padal — Bonus Features & Docs).
// Pure functions, no React, so every form and every algorithm can share the same rules
// and they can be tested with `npm test`.

/** The limits from the project spec. */
export const LIMITS = {
  minProcesses: 1,
  maxProcesses: 10,
  minArrival: 0, // arrival time must be >= 0
  minBurst: 1, // burst time must be >= 1 (0 is rejected)
  minPriority: 1, // priority must be >= 1 (lower number = higher priority)
  minQuantum: 1, // Round Robin time quantum must be >= 1
} as const;

/** Either a clean whole number, or an error message to show under the field. */
export type FieldResult = { ok: true; value: number } | { ok: false; error: string };

// A plain decimal number: optional minus sign, digits, optional fractional part.
// Anything else ("abc", "1e3", "5 5", "0x10", "--2") counts as non-numeric.
const NUMBER = /^[-+]?(\d+(\.\d*)?|\.\d+)$/;

/**
 * Check one raw text input. Order of checks (first failure wins):
 *  1. empty            -> "<Label> is required."
 *  2. not a number     -> "<Label> must be a number."
 *  3. has decimals     -> "<Label> must be a whole number."
 *  4. below min        -> a message specific to the limit (negative / zero / too small)
 *  5. above max        -> "<Label> must be at most <max>."
 */
export function validateWholeNumber(raw: string, label: string, min: number, max?: number): FieldResult {
  const text = raw.trim();
  if (text === "") return { ok: false, error: `${label} is required.` };
  if (!NUMBER.test(text)) return { ok: false, error: `${label} must be a number.` };

  const value = Number(text);
  if (!Number.isInteger(value)) return { ok: false, error: `${label} must be a whole number.` };

  if (value < min) {
    if (value < 0) return { ok: false, error: `${label} cannot be negative.` };
    if (value === 0) return { ok: false, error: `${label} cannot be 0 (minimum is ${min}).` };
    return { ok: false, error: `${label} must be at least ${min}.` };
  }
  if (max !== undefined && value > max) return { ok: false, error: `${label} must be at most ${max}.` };

  return { ok: true, value };
}

// One helper per field so the error wording is the same everywhere in the app.
export const validateArrival = (raw: string) => validateWholeNumber(raw, "Arrival time", LIMITS.minArrival);
export const validateBurst = (raw: string) => validateWholeNumber(raw, "Burst time", LIMITS.minBurst);
export const validatePriority = (raw: string) => validateWholeNumber(raw, "Priority", LIMITS.minPriority);
export const validateQuantum = (raw: string) => validateWholeNumber(raw, "Time quantum", LIMITS.minQuantum);
export const validateProcessCount = (raw: string) =>
  validateWholeNumber(raw, "Number of processes", LIMITS.minProcesses, LIMITS.maxProcesses);

/**
 * Last line of defence for already-parsed numbers (e.g. inside addProcess),
 * so a bad value can never reach the scheduling engine even if a form forgets to check.
 */
export function isValidProcessInput(arrival: number, burst: number, priority?: number): boolean {
  const whole = (n: number, min: number) => Number.isInteger(n) && n >= min;
  return (
    whole(arrival, LIMITS.minArrival) &&
    whole(burst, LIMITS.minBurst) &&
    (priority === undefined || whole(priority, LIMITS.minPriority))
  );
}
