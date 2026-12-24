/**
 * How long the coffee lasts, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/caffeine_kinetics.py` — one compartment
 * with a first-order uptake, each cup's two exponentials added up, the day
 * repeated as a geometric series, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the cups, the body and the half-life and the curve
 * of the day follows at once, at sixty frames a second. Closed forms, no time
 * loop. A change to the model is made in Python first.
 */

// The body's water a kilogram, the half-life and the uptake are the server's
// defaults, which the page asks for, so they are not ported (`simulate.test.ts`
// names them); what the port computes with are the day's own fields.
export const REACHES = 0.99;
export const WAKEFUL_MG = 100.0;
export const DAY_H = 24.0;
export const MOST_H = 72.0;

/** The engine's `Day`: the drinker, the day's cups and when they go to bed. */
export interface Day {
  mass_kg: number;
  half_life_h: number;
  volume_l_per_kg: number;
  absorb_per_h: number;
  cups: number;
  first_h: number;
  every_h: number;
  mg: number;
  bed_h: number;
}

/** The engine's `DoseFigures`. */
export interface DoseFigures {
  peak_h: number;
  peak_mg_per_l: number;
  peak_at_h: number;
  bed_mg_per_l: number;
  bed_mg: number;
  last_share: number | null;
  quiet_h: number | null;
  settled_bed_mg_per_l: number;
}

const within = (x: number, low: number, high: number) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Day.__post_init__`: the same bounds, the same refusals. */
function checkDay(d: Day): void {
  if (!within(d.mass_kg, 30, 200)) throw new Error("the body's mass is 30 to 200 kg");
  if (!within(d.half_life_h, 1.5, 16)) throw new Error("the half-life is 1.5 to 16 h");
  if (!within(d.volume_l_per_kg, 0.3, 1.2)) throw new Error("the body's water is 0.3 to 1.2 L a kilogram");
  if (!within(d.absorb_per_h, 0.5, 30)) throw new Error("a cup goes over at 0.5 to 30 a share an hour");
  if (!(Number.isInteger(d.cups) && within(d.cups, 0, 8))) throw new Error("naught to 8 cups are drunk");
  if (!within(d.first_h, 0, DAY_H)) throw new Error("the first cup is drunk at hour 0 to 24");
  if (!within(d.every_h, 0.5, 12)) throw new Error("the cups are 0.5 to 12 h apart");
  if (!within(d.mg, 0, 400)) throw new Error("a cup holds naught to 400 mg of caffeine");
  if (!within(d.bed_h, 12, 30)) throw new Error("bedtime is at hour 12 to 30");
}

function checkHour(hour: number): void {
  if (!within(hour, 0, MOST_H)) throw new Error(`the day is followed from hour 0 to ${MOST_H}`);
}

export function breakDownPerH(d: Day): number {
  return Math.LN2 / d.half_life_h;
}

export function waterL(d: Day): number {
  return d.mass_kg * d.volume_l_per_kg;
}

export function cupHours(d: Day): number[] {
  return Array.from({ length: d.cups }, (_, k) => d.first_h + k * d.every_h);
}

/** What is left of one cup's two exponentials, the slow one and the fast one. */
function shares(d: Day, waited: number, repeat: boolean): [number, number] {
  const ke = breakDownPerH(d);
  const ka = d.absorb_per_h;
  let slow = Math.exp(-ke * waited);
  let fast = Math.exp(-ka * waited);
  if (repeat) {
    slow /= 1 - Math.exp(-ke * DAY_H);
    fast /= 1 - Math.exp(-ka * DAY_H);
  }
  return [slow, fast];
}

function sumOverCups(d: Day, hour: number, weigh: [number, number], repeat: boolean): number {
  let total = 0;
  for (const drunk of cupHours(d)) {
    const waited = repeat ? (((hour - drunk) % DAY_H) + DAY_H) % DAY_H : hour - drunk;
    if (waited < 0) continue;
    const [slow, fast] = shares(d, waited, repeat);
    total += weigh[0] * slow + weigh[1] * fast;
  }
  return total;
}

function bloodWeights(d: Day): [number, number] {
  const ke = breakDownPerH(d);
  const ka = d.absorb_per_h;
  const share = ((REACHES * d.mg) / waterL(d)) * (ka / (ka - ke));
  return [share, -share];
}

function bodyWeights(d: Day): [number, number] {
  const ke = breakDownPerH(d);
  const ka = d.absorb_per_h;
  const share = (REACHES * d.mg) / (ka - ke);
  return [share * ka, -share * ke];
}

export function bloodMgPerL(d: Day, hour: number): number {
  checkHour(hour);
  return sumOverCups(d, hour, bloodWeights(d), false);
}

export function bodyMg(d: Day, hour: number): number {
  checkHour(hour);
  return sumOverCups(d, hour, bodyWeights(d), false);
}

export function settledMgPerL(d: Day, hour: number): number {
  checkHour(hour);
  return sumOverCups(d, hour, bloodWeights(d), true);
}

export function peakAfterCup(d: Day): number {
  const ke = breakDownPerH(d);
  const ka = d.absorb_per_h;
  return Math.log(ka / ke) / (ka - ke);
}

function highest(d: Day, hours: number[]): [number, number] {
  let bestAt = Math.min(hours[0] + peakAfterCup(d), MOST_H);
  let best = bloodMgPerL(d, bestAt);
  for (const drunk of hours.slice(1)) {
    const at = Math.min(drunk + peakAfterCup(d), MOST_H);
    const level = bloodMgPerL(d, at);
    if (level > best) {
      best = level;
      bestAt = at;
    }
  }
  return [best, bestAt];
}

function fallsUnder(d: Day, mark: number, hours: number[]): number | null {
  const ends = [...hours.map((h) => Math.min(h, MOST_H)), MOST_H];
  for (let k = hours.length - 1; k >= 0; k--) {
    let low = ends[k];
    let high = ends[k + 1];
    if (bodyMg(d, low) < mark || bodyMg(d, high) >= mark) continue;
    for (let i = 0; i < 50; i++) {
      const middle = (low + high) / 2;
      if (bodyMg(d, middle) >= mark) low = middle;
      else high = middle;
    }
    return (low + high) / 2;
  }
  return null;
}

export function figures(d: Day): DoseFigures {
  checkDay(d);
  const hours = cupHours(d);
  const bed = Math.min(d.bed_h, MOST_H);
  const peak = peakAfterCup(d);
  if (hours.length === 0 || d.mg === 0) {
    return {
      peak_h: peak,
      peak_mg_per_l: 0,
      peak_at_h: bed,
      bed_mg_per_l: 0,
      bed_mg: 0,
      last_share: null,
      quiet_h: null,
      settled_bed_mg_per_l: 0,
    };
  }
  const [high, highAt] = highest(d, hours);
  const waited = bed - hours[hours.length - 1];
  return {
    peak_h: peak,
    peak_mg_per_l: high,
    peak_at_h: highAt,
    bed_mg_per_l: bloodMgPerL(d, bed),
    bed_mg: bodyMg(d, bed),
    last_share: waited >= 0 ? 2 ** (-waited / d.half_life_h) : null,
    quiet_h: fallsUnder(d, WAKEFUL_MG, hours),
    settled_bed_mg_per_l: settledMgPerL(d, bed),
  };
}
