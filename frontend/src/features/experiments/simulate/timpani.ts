/**
 * The drum with a note, in the browser: a port of `backend/staunlabor/domain/experiments/kettledrum.py` (a round head,
 * the air it has to move on both sides, the kettle's air as a load or a spring, the sound each swing carries off and
 * what a blow gives it), held to it by `simulate.test.ts`. The zeros of Bessel's functions and the modes' squares are
 * the drum's port's (`drum.ts`), as the engine takes them from the drum's engine.
 *
 * Why here: the reader moves the mallet, the tension and the kettle's floor, and the drawing follows. A change to the
 * model is made in Python first.
 */

import { besselZero, normSq } from "./drum";

export const RADIUS_M = 0.32;
export const DENSITY_KG_M2 = 0.262;
export const AIR_KG_M3 = 1.204;
const SOUND_M_S = 343.0;
export const MODES = [0, 1, 2, 3, 4, 5] as const;
export const SURROUNDS = ["none", "wall", "kettle"] as const;
export const TENSIONS_N_M = [3000.0, 9000.0] as const;
export const STRIKES_CM = [0.0, 30.0] as const;
export const DEPTHS_CM = [10.0, 80.0] as const;
export const TIMES_S = [0.0, 3.0] as const;

const ROUND = 40;
const STEP = 2.0;
const CUT = 40.0;
const PIECES = 24;
const SHAPES = 8;
const HALVINGS = 50;

export type Surround = (typeof SURROUNDS)[number];

/** The engine's `Drum`: what the head has around it, its tension, where the mallet lands, the kettle's depth, the time
 *  since the blow. */
export interface Drum {
  surround: Surround;
  tension_n_m: number;
  strike_cm: number;
  depth_cm: number;
  time_s: number;
}

/** The engine's `DrumheadFigures`: one of each list for every mode of `MODES`. */
export interface DrumheadFigures {
  tones_hz: number[];
  air_kg_m2: number[];
  parts: number[];
  ring_s: (number | null)[];
  level_db: (number | null)[];
  loudest: number | null;
  off_semitones: number;
}

function check(drum: Drum): void {
  if (!SURROUNDS.includes(drum.surround)) throw new Error(`the head's surround is one of ${SURROUNDS.join(", ")}`);
  const spans = [
    ["tension, N/m,", drum.tension_n_m, TENSIONS_N_M],
    ["strike, cm from the middle,", drum.strike_cm, STRIKES_CM],
    ["kettle's depth, cm,", drum.depth_cm, DEPTHS_CM],
    ["time, s,", drum.time_s, TIMES_S],
  ] as const;
  for (const [name, value, [lo, hi]] of spans) {
    if (!(value >= lo && value <= hi)) throw new Error(`the ${name} is ${lo} to ${hi}`);
  }
}

function bessel(m: number, x: number): number {
  let total = m % 2 === 0 ? 1 : 0;
  for (let i = 1; i < ROUND; i++) {
    const angle = (Math.PI * i) / ROUND;
    total += Math.cos(m * angle - x * Math.sin(angle));
  }
  return total / ROUND;
}

const slope = (m: number, x: number) => (m === 0 ? -bessel(1, x) : 0.5 * (bessel(m - 1, x) - bessel(m + 1, x)));

const flats = new Map<number, number[]>();

/** The first zeros of `J_m'`, kept once found; for `m = 0` the first is 0. */
function flat(m: number): number[] {
  const known = flats.get(m);
  if (known) return known;
  const found = m === 0 ? [0.0] : [];
  const step = 0.5;
  let lo = 0.25;
  let before = slope(m, lo);
  while (found.length < SHAPES) {
    const after = slope(m, lo + step);
    if (after > 0 !== before > 0) {
      let a = lo;
      let b = lo + step;
      for (let i = 0; i < HALVINGS; i++) {
        const mid = 0.5 * (a + b);
        if (slope(m, mid) > 0 === before > 0) a = mid;
        else b = mid;
      }
      found.push(0.5 * (a + b));
    }
    lo += step;
    before = after;
  }
  flats.set(m, found);
  return found;
}

/** `2j²·J_m(κ)²/(κ² − j²)²`. */
function spectrum(m: number, kappa: number): number {
  const j = besselZero(m, 1);
  if (Math.abs(kappa - j) < 1e-7) return 0.5 * bessel(m + 1, j) ** 2;
  return 2 * ((j * bessel(m, kappa)) / (kappa * kappa - j * j)) ** 2;
}

function outside(m: number, k: number): number {
  let total = 0.5 * spectrum(m, k);
  for (let i = 1; i <= Math.round(CUT / STEP); i++) total += spectrum(m, Math.hypot(k, i * STEP));
  return STEP * total;
}

function radiated(m: number, k: number): number {
  const piece = Math.PI / 2 / PIECES;
  let total = 0;
  for (let i = 1; i <= PIECES; i++) {
    const kappa = k * Math.sin(i * piece);
    total += (i === PIECES ? 1 : i % 2 ? 4 : 2) * spectrum(m, kappa) * kappa;
  }
  return (total * piece) / 3;
}

function inside(m: number, k: number, depth: number): number {
  const j = besselZero(m, 1);
  let total = 0;
  for (const y of flat(m)) {
    const share = (4 * (j / (j * j - y * y)) ** 2) / (m ? 1 - (m / y) ** 2 : 1);
    if (y === 0) {
      total -= share / (k * Math.tan(k * depth));
    } else {
      const q = Math.sqrt(y * y - k * k);
      total += share / (q * Math.tanh(q * depth));
    }
  }
  return total;
}

function load(m: number, k: number, drum: Drum): number {
  const out = outside(m, k);
  return drum.surround === "wall" ? 2 * out : out + inside(m, k, drum.depth_cm / 100 / RADIUS_M);
}

interface Tone {
  hz: number;
  air_kg_m2: number;
  fall_per_s: number;
}

function solved(m: number, drum: Drum): Tone {
  const toHz = SOUND_M_S / (2 * Math.PI * RADIUS_M);
  const bare = (besselZero(m, 1) * Math.sqrt(drum.tension_n_m / DENSITY_KG_M2)) / SOUND_M_S;
  if (drum.surround === "none") return { hz: bare * toHz, air_kg_m2: 0, fall_per_s: 0 };
  const heavy = (AIR_KG_M3 * RADIUS_M) / DENSITY_KG_M2;
  const own = m ? flat(m)[0] : Math.min((Math.PI * RADIUS_M * 100) / drum.depth_cm, flat(0)[1]);
  let lo = 0;
  let hi = drum.surround === "wall" ? bare : own;
  for (let i = 0; i < HALVINGS; i++) {
    const k = 0.5 * (lo + hi);
    if (k * k * (1 + heavy * load(m, k, drum)) < bare * bare) lo = k;
    else hi = k;
  }
  const k = 0.5 * (lo + hi);
  const air = heavy * load(m, k, drum);
  const sides = drum.surround === "wall" ? 2 : 1;
  const fall = (((heavy * k * SOUND_M_S) / RADIUS_M) * sides * radiated(m, k)) / (2 * (1 + air));
  return { hz: k * toHz, air_kg_m2: air * DENSITY_KG_M2, fall_per_s: fall };
}

/** The last head's tones: while the sound dies away only the time changes, sixty times a second. */
let kept: { key: string; tones: Tone[] } | null = null;

function tonesOf(drum: Drum): Tone[] {
  const key = `${drum.surround} ${drum.tension_n_m} ${drum.depth_cm}`;
  if (kept?.key !== key) kept = { key, tones: MODES.map((m) => solved(m, drum)) };
  return kept.tones;
}

export function figures(drum: Drum): DrumheadFigures {
  check(drum);
  const tones = tonesOf(drum);
  const parts = tones.map((tone) => (2 * tone.hz) / tones[1].hz);
  const sounds = tones.map((tone, m) => {
    const shape = bessel(m, (besselZero(m, 1) * drum.strike_cm) / 100 / RADIUS_M);
    const energy = m && drum.strike_cm === 0 ? 0 : shape ** 2 / (normSq(m, 1) * (DENSITY_KG_M2 + tone.air_kg_m2));
    return 2 * tone.fall_per_s * energy;
  });
  const most = Math.max(...sounds);
  const levels = sounds.map((sound, m) =>
    sound > 0 ? 10 * Math.log10(sound / most) - 20 * Math.log10(Math.E) * tones[m].fall_per_s * drum.time_s : null,
  );
  let loudest: number | null = null;
  let strongest = -Infinity;
  for (const m of MODES) {
    const level = levels[m];
    if (level !== null && level >= strongest) {
      loudest = m;
      strongest = level;
    }
  }
  return {
    tones_hz: tones.map((tone) => tone.hz),
    air_kg_m2: tones.map((tone) => tone.air_kg_m2),
    parts,
    ring_s: tones.map((tone) => (tone.fall_per_s > 0 ? Math.log(1000) / tone.fall_per_s : null)),
    level_db: levels,
    loudest,
    off_semitones: Math.max(...MODES.slice(2).map((m) => Math.abs(12 * Math.log2(parts[m] / (m + 1))))),
  };
}
