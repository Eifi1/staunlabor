/**
 * The right gear, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/bicycle_gearing.py`:
 * the metres a turn of the pedals carries, the legs' line of force at one oxygen uptake, what the road takes, the steady
 * ride in one gear and all twenty side by side, held to it by `simulate.test.ts`.
 *
 * Why here: the reader shifts and moves the slope, and the bicycle and the chart follow at once. Closed forms, no time
 * loop. A change to the model is made in Python first.
 */

export const G = 9.80665;
export const AIR_KG_M3 = 1.225;
export const WHEEL_M = 0.672;
export const CRANK_M = 0.17;
export const RINGS = [34, 50] as const;
export const SPROCKETS = [32, 28, 25, 22, 19, 17, 15, 13, 12, 11] as const;
export const ROLLING = 0.005;
export const DRAG_M2 = 0.3;
export const CHAIN = 0.94;
export const OXYGEN = [
  [60, 12.43, 274.11],
  [90, 11.66, 624.82],
  [120, 11.27, 1155.98],
] as const;

/** The engine's `Setup`: the slope in %, the oxygen uptake in l/min, the mass with the rider, the gear's teeth. */
export interface Setup {
  slope_pct: number;
  oxygen_l: number;
  mass_kg: number;
  ring: number;
  sprocket: number;
}

/** The engine's `Legs`. */
export interface Legs {
  b: number;
  a: number;
  best_rpm: number;
  best_w: number;
}

/** The engine's `Ride`. */
export interface Ride {
  development_m: number;
  cadence_rpm: number;
  speed_kmh: number;
  crank_w: number;
  pedal_n: number;
}

/** The engine's `GearFigures`. */
export interface GearFigures {
  rides: Ride[];
  chosen: number;
  best: number;
  legs: Legs;
  gain: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && lo <= x && x <= hi;
const ringAt = (teeth: number) => RINGS.findIndex((z) => z === teeth);
const sprocketAt = (teeth: number) => SPROCKETS.findIndex((z) => z === teeth);

function checkSetup(s: Setup): void {
  if (!within(s.slope_pct, 0, 20)) throw new Error("the road climbs by 0 to 20 %");
  if (!within(s.oxygen_l, 1.5, 4)) throw new Error("the legs take 1.5 to 4 litres of oxygen a minute");
  if (!within(s.mass_kg, 50, 130)) throw new Error("the bicycle and its rider weigh 50 to 130 kg");
  if (ringAt(s.ring) < 0 || sprocketAt(s.sprocket) < 0) throw new Error("there is no such gear on this bicycle");
}

function developmentM(ring: number, sprocket: number): number {
  return (Math.PI * WHEEL_M * ring) / sprocket;
}

export function legs(oxygenL: number): Legs {
  const [f60, f90, f120] = OXYGEN.map(([rpm, perW, base]) => (1000 * oxygenL - base) / perW / rpm);
  const a = (f60 - f120) / 60;
  const b = (f60 + f90 + f120) / 3 + 90 * a;
  return { b, a, best_rpm: b / (2 * a), best_w: (b * b) / (4 * a) };
}

function roadN(s: Setup, speedMs: number): number {
  const angle = Math.atan(s.slope_pct / 100);
  const weight = s.mass_kg * G;
  return weight * (Math.sin(angle) + ROLLING * Math.cos(angle)) + 0.5 * AIR_KG_M3 * DRAG_M2 * speedMs ** 2;
}

export function ride(s: Setup, development: number): Ride {
  if (!(Number.isFinite(development) && development > 0)) {
    throw new Error("a turn of the pedals carries the bicycle forward");
  }
  const line = legs(s.oxygen_l);
  const spare = line.b - (roadN(s, 0) * development) / (60 * CHAIN);
  let n = 0;
  if (spare > 0) {
    const drag = (0.5 * AIR_KG_M3 * DRAG_M2 * development ** 3) / (60 ** 3 * CHAIN);
    n = (2 * spare) / (line.a + Math.sqrt(line.a ** 2 + 4 * drag * spare));
  }
  const perRpm = line.b - line.a * n;
  return {
    development_m: development,
    cadence_rpm: n,
    speed_kmh: 0.06 * development * n,
    crank_w: perRpm * n,
    pedal_n: (perRpm * 60) / (2 * Math.PI * CRANK_M),
  };
}

export function figures(s: Setup): GearFigures {
  checkSetup(s);
  const rides = RINGS.flatMap((ring) => SPROCKETS.map((sprocket) => ride(s, developmentM(ring, sprocket))));
  const chosen = ringAt(s.ring) * SPROCKETS.length + sprocketAt(s.sprocket);
  const best = rides.reduce((top, { speed_kmh }, i) => (speed_kmh > rides[top].speed_kmh ? i : top), 0);
  return {
    rides,
    chosen,
    best,
    legs: legs(s.oxygen_l),
    gain: rides[chosen].development_m / (2 * Math.PI * CRANK_M),
  };
}
