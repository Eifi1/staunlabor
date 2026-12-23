/**
 * The gas in the cellar, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/decay_chain.py` — the radon and its
 * three short-lived children in the cellar's air, where the balance lies and
 * how the air gets there, exactly, without steps — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the days run past frame by frame, and the reader airs the cellar
 * and changes the leak while they do. A change to the model is made in Python
 * first.
 */

export const HALF_LIVES_H = [3.8232 * 24, 3.071 / 60, 26.916 / 60, 19.8 / 60] as const;
export const OUTSIDE_BQ_M3 = 10.0;
export const OPEN_PER_H = 10.0;
export const INFLOW = [0.0, 1000.0] as const;
export const AIR_PER_H = [0.0, 20.0] as const;
export const DAYS = [0.0, 3650.0] as const;

const RATES = HALF_LIVES_H.map((half) => Math.log(2) / half);

/** Radon, polonium-218, lead-214 and bismuth-214 in the air, each in Bq/m³. */
export type Air = readonly [number, number, number, number];
/** Outdoor air, as the cellar starts: radon alone. */
export const FRESH: Air = [OUTSIDE_BQ_M3, 0.0, 0.0, 0.0];

/** The engine's `Cellar`: what comes in, how often the air changes, the days since it was full of outdoor air. */
export interface Cellar {
  inflow_bq_m3_h: number;
  air_per_h: number;
  days: number;
}

/** The engine's `CellarReading`. */
export interface CellarReading {
  radon: number;
  polonium: number;
  lead: number;
  bismuth: number;
  final: number;
  decays: number;
  atoms_m3: number;
  decays_here: number;
  half_way_h: number;
}

const within = (x: number, [low, high]: readonly [number, number]) => Number.isFinite(x) && x >= low && x <= high;

function checkCellar(cellar: Cellar): void {
  if (!within(cellar.inflow_bq_m3_h, INFLOW)) throw new Error("the inflow is 0 to 1000 Bq/(m³·h)");
  if (!within(cellar.air_per_h, AIR_PER_H)) throw new Error("the air changes 0 to 20 times an hour");
  if (!within(cellar.days, DAYS)) throw new Error("the days are 0 to 3650");
}

/** Where the air ends: as much comes as goes, at every station. */
export function steady(cellar: Cellar): Air {
  checkCellar(cellar);
  const v = cellar.air_per_h;
  let level = (cellar.inflow_bq_m3_h + v * OUTSIDE_BQ_M3) / (v + RATES[0]);
  const air = [level];
  for (const rate of RATES.slice(1)) {
    level = (rate * level) / (rate + v);
    air.push(level);
  }
  return [air[0], air[1], air[2], air[3]];
}

/** The air `hours` on, exactly: what is off the balance fades in four parts, one for each
 *  station, that go by `e^(−(λ_m + v)·t)`. */
export function after(cellar: Cellar, air: Air, hours: number): Air {
  if (!(Number.isFinite(hours) && hours >= 0)) throw new Error("the hours are not negative");
  const end = steady(cellar);
  const left = air.map((now, i) => now - end[i]);
  const out = [...end];
  RATES.forEach((own, m) => {
    // The part that fades at station m's own rate, and what it feeds further down.
    let part = left[m];
    const fade = Math.exp(-(own + cellar.air_per_h) * hours);
    for (let i = m; i < RATES.length; i++) {
      if (i > m) {
        part *= RATES[i] / (RATES[i] - own);
        left[i] -= part;
      }
      out[i] += part * fade;
    }
  });
  return [out[0], out[1], out[2], out[3]];
}

/** What the page shows of `air` in `cellar`. */
export function reading(cellar: Cellar, air: Air): CellarReading {
  const [radon, polonium, lead, bismuth] = air;
  const leaves = RATES[0] + cellar.air_per_h;
  return {
    radon,
    polonium,
    lead,
    bismuth,
    final: steady(cellar)[0],
    decays: radon + polonium + lead + 2 * bismuth,
    atoms_m3: (radon * 3600) / RATES[0],
    decays_here: RATES[0] / leaves,
    half_way_h: Math.log(2) / leaves,
  };
}

/** The air `days` after the cellar was full of outdoor air. */
export function start(cellar: Cellar): Air {
  return after(cellar, FRESH, cellar.days * 24);
}
