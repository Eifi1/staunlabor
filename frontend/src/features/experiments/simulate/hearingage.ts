/**
 * The tone only the young hear, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hearing_range.py` — how strong a tone of a given pitch must be for the typical ear of a
 * given age, the highest tone it hears, and up to which age a tone is heard — held to it by `simulate.test.ts`.
 *
 * Why here: the tone climbs while the reader watches, and the line of the ear's upper end follows the sliders. A change to
 * the model is made in Python first.
 */

export const PITCHES_HZ = [1000, 1500, 2000, 3000, 4000, 6000, 8000, 9000, 10000, 11200, 12500, 14000, 16000];
export const QUIET_DB = [2.4, 2.4, -1.3, -5.8, -5.4, 4.3, 12.6, 13.9, 13.9, 13.0, 12.3, 18.4, 40.2];
export const MEN = [
  [7.02e-4, 2.494],
  [1.09e-3, 2.446],
  [1.56e-3, 2.404],
  [2.54e-3, 2.35],
  [3.4e-3, 2.325],
  [4.53e-3, 2.315],
  [5.06e-3, 2.328],
];
export const WOMEN = [
  [2.21e-4, 2.805],
  [2.53e-4, 2.813],
  [3.12e-4, 2.792],
  [4.88e-4, 2.728],
  [7.37e-4, 2.66],
  [1.47e-3, 2.539],
  [2.53e-3, 2.439],
];
export const HIGH = [
  [0.021, 2],
  [0.024, 2],
  [0.029, 2],
  [0.24, 1.5],
  [0.32, 1.5],
  [0.36, 1.5],
];
export const FIRST_AGE = 18;
export const LAST_AGE = 70;
export const AGES = [20, 30, 40, 50, 60, 70];
export const LEVEL_DB: [number, number] = [40, 80];
export const HALVINGS = 60;

export type Ears = "men" | "women";

/** The engine's `Tone`: its pitch, its strength where the listener is, and whose ears hear it. */
export interface Tone {
  hz: number;
  level_db: number;
  ears: Ears;
}

/** The engine's `HearingFigures`: who of the six hears the tone, the highest tone each hears, up to which age this one is
 *  heard (null: at none), and how strong it must be at 20 and at 40. */
export interface HearingFigures {
  hears: boolean[];
  edges_hz: number[];
  last_age: number | null;
  young_db: number;
  middle_db: number;
}

function checkTone({ hz, level_db, ears }: Tone): void {
  if (!(hz >= PITCHES_HZ[0] && hz <= PITCHES_HZ[PITCHES_HZ.length - 1])) {
    throw new Error("the tone has 1000 to 16000 Hz");
  }
  if (!(level_db >= LEVEL_DB[0] && level_db <= LEVEL_DB[1])) throw new Error("the tone is 40 to 80 dB strong");
  if (ears !== "men" && ears !== "women") throw new Error("the ears are men's or women's");
}

function lossDb(index: number, age: number, ears: Ears): number {
  const low = ears === "men" ? MEN : WOMEN;
  const [alpha, beta] = index < low.length ? low[index] : HIGH[index - low.length];
  return alpha * (age - FIRST_AGE) ** beta;
}

const measuredDb = (index: number, age: number, ears: Ears) => QUIET_DB[index] + lossDb(index, age, ears);

/** The faintest tone of `hz` the typical ear of `age` hears, dB. */
export function neededDb(hz: number, age: number, ears: Ears): number {
  let k = 1;
  while (PITCHES_HZ[k] < hz) k += 1;
  const low = measuredDb(k - 1, age, ears);
  const high = measuredDb(k, age, ears);
  return low + ((high - low) * Math.log(hz / PITCHES_HZ[k - 1])) / Math.log(PITCHES_HZ[k] / PITCHES_HZ[k - 1]);
}

/** The highest tone of `levelDb` the typical ear of `age` hears, Hz; 16 kHz if it hears that one too. */
export function edgeHz(levelDb: number, age: number, ears: Ears): number {
  let low = measuredDb(0, age, ears);
  for (let k = 1; k < PITCHES_HZ.length; k++) {
    const high = measuredDb(k, age, ears);
    if (high > levelDb) {
      return PITCHES_HZ[k - 1] * (PITCHES_HZ[k] / PITCHES_HZ[k - 1]) ** ((levelDb - low) / (high - low));
    }
    low = high;
  }
  return PITCHES_HZ[PITCHES_HZ.length - 1];
}

function lastAge({ hz, level_db, ears }: Tone): number | null {
  let low = FIRST_AGE;
  let high = LAST_AGE;
  if (neededDb(hz, low, ears) > level_db) return null;
  if (neededDb(hz, high, ears) <= level_db) return high;
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (neededDb(hz, middle, ears) <= level_db) low = middle;
    else high = middle;
  }
  return low;
}

/** The page's figures for one tone. */
export function figures(tone: Tone): HearingFigures {
  checkTone(tone);
  const { hz, level_db, ears } = tone;
  return {
    hears: AGES.map((age) => neededDb(hz, age, ears) <= level_db),
    edges_hz: AGES.map((age) => edgeHz(level_db, age, ears)),
    last_age: lastAge(tone),
    young_db: neededDb(hz, AGES[0], ears),
    middle_db: neededDb(hz, AGES[2], ears),
  };
}
