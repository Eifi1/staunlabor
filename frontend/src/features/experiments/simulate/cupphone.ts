/**
 * The voice on a thread, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/string_telephone.py` — when and how loud a voice arrives over a stretched cotton
 * thread, by Onizuka's measurements of 1986, and through the open air; how far the thread hangs through — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders while the sound runs. The page's start comes with the defaults. A change to the
 * model is made in Python first.
 */

export const THREAD_M_S = 3230;
export const AIR_M_S = 343;
const LOSS_DB_M = 0.1;
/** What the far cup has over the near one, dB, for a pull by the weight of so many grams, read off the curve in the paper's fig. 8. */
export const MEASURED: readonly (readonly [number, number])[] = [
  [10, -11.5],
  [20, -7.5],
  [40, -4.5],
  [70, -3.5],
  [100, -4],
  [200, -6.5],
  [400, -11.5],
  [600, -15.5],
  [1000, -22],
];
const MEASURED_M = 7.5;
const STEADY_G = 40;
const THREAD_KG_M = 6.6e-5;
export const G0 = 9.80665;
const MOUTH_M = 0.05;
export const HEIGHT_M = 1.2;
export const QUIET_DB = 30;
export const LEVEL_DB: readonly [number, number] = [20, 70];
export const LENGTH_M: readonly [number, number] = [5, 100];
export const PULL_N: readonly [number, number] = [0.1, 9.8];
export const THREADS = ["free", "held", "slack"] as const;

export type Thread = (typeof THREADS)[number];

/** The engine's `Phone`. */
export interface Phone {
  level_db: number;
  length_m: number;
  pull_n: number;
  thread: Thread;
}

type Outcome = "heard" | "both" | "faint" | "slack" | "ground" | "held";

/** The engine's `PhoneFigures`. */
export interface PhoneFigures {
  outcome: Outcome;
  thread_ms: number | null;
  air_ms: number;
  pluck_ms: number | null;
  sag_m: number | null;
  longest_m: number;
  cup_db: number;
  thread_db: number | null;
  air_db: number;
  unsteady: boolean;
}

/** The engine's `Phone.__post_init__`: the same bounds, the same refusals. */
function checkPhone(phone: Phone): void {
  const bounds: [number, readonly [number, number], string][] = [
    [phone.level_db, LEVEL_DB, "the voice, dB,"],
    [phone.length_m, LENGTH_M, "the thread, m,"],
    [phone.pull_n, PULL_N, "the pull, N,"],
  ];
  for (const [value, [low, high], what] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(`${what} is ${low} to ${high}`);
  }
  if (!THREADS.includes(phone.thread)) throw new Error(`the thread is one of ${THREADS.join(", ")}`);
}

const pluckMS = (pullN: number) => Math.sqrt(pullN / THREAD_KG_M);

export function airDb(levelDb: number, metres: number): number {
  return levelDb - 20 * Math.log10(metres);
}

export function carryDb(lengthM: number, pullN: number): number {
  const grams = Math.min(MEASURED[MEASURED.length - 1][0], Math.max(MEASURED[0][0], (1000 * pullN) / G0));
  let after = 1;
  while (grams > MEASURED[after][0]) after += 1;
  const [g0, e0] = MEASURED[after - 1];
  const [g1, e1] = MEASURED[after];
  return e0 + ((e1 - e0) * Math.log(grams / g0)) / Math.log(g1 / g0) - LOSS_DB_M * (lengthM - MEASURED_M);
}

const sagM = (lengthM: number, pullN: number) => (THREAD_KG_M * G0 * lengthM ** 2) / (8 * pullN);

function outcomeOf(phone: Phone, sag: number, threadDb: number, throughAir: number): Outcome {
  if (phone.thread === "slack") return "slack";
  if (sag >= HEIGHT_M) return "ground";
  if (phone.thread === "held") return "held";
  if (threadDb < QUIET_DB) return "faint";
  return throughAir >= QUIET_DB ? "both" : "heard";
}

export function figures(phone: Phone): PhoneFigures {
  checkPhone(phone);
  const { length_m: length, pull_n: pull } = phone;
  const sag = sagM(length, pull);
  const cup = airDb(phone.level_db, MOUTH_M);
  const threadDb = cup + carryDb(length, pull);
  const throughAir = airDb(phone.level_db, length);
  const outcome = outcomeOf(phone, sag, threadDb, throughAir);
  const hangs = outcome !== "slack" && outcome !== "ground";
  const carries = hangs && outcome !== "held";
  return {
    outcome,
    thread_ms: carries ? (1000 * length) / THREAD_M_S : null,
    air_ms: (1000 * length) / AIR_M_S,
    pluck_ms: carries ? (1000 * length) / pluckMS(pull) : null,
    sag_m: hangs ? sag : null,
    longest_m: Math.sqrt((8 * pull * HEIGHT_M) / (THREAD_KG_M * G0)),
    cup_db: cup,
    thread_db: carries ? threadDb : null,
    air_db: throughAir,
    unsteady: hangs && (1000 * pull) / G0 < STEADY_G,
  };
}
