/**
 * The drying drop of coffee, in the browser: a port of `backend/staunlabor/domain/experiments/coffee_ring.py` — what
 * evaporates where, how fast the water flows outwards after it, where each grain is and how much of the coffee lies in the
 * rim — held to it by `simulate.test.ts`.
 *
 * Why here: hundreds of grains move at 60 frames a second. Closed forms, no time loop. A change to the model is made in
 * Python first.
 */

const DIFFUSION = 24e-6;
const DENSITY = 998.0;
const SATURATED = 0.0173;

export type Air = "open" | "bath" | "hole";
const EXPONENT: Record<Air, number> = { open: 0.5, bath: 0.0, hole: -1.0 };

const FROM_EDGE_MM = 0.1;
export const RADIUS_MM: readonly [number, number] = [1.0, 5.0];
export const ANGLE_DEG: readonly [number, number] = [5.0, 30.0];
export const HUMIDITY: readonly [number, number] = [0.0, 90.0];

/** The engine's `Drop`. */
export interface Drop {
  radius_mm: number;
  angle_deg: number;
  humidity: number;
  air: Air;
}

/** The engine's `CoffeeringFigures`. */
export interface CoffeeringFigures {
  dry_s: number;
  loss_ug_s: number;
  volume_ul: number;
  height_mm: number;
  ring: number;
  origin_mm: number;
  speed_um_s: number | null;
  balance: number | null;
}

const within = (v: number, [least, most]: readonly [number, number]) => v >= least && v <= most;

/** The engine's `Drop.__post_init__`: the same bounds, the same refusals. */
function checkDrop(drop: Drop): void {
  if (!within(drop.radius_mm, RADIUS_MM)) throw new Error("a drop is 1 to 5 mm in radius");
  if (!within(drop.angle_deg, ANGLE_DEG)) throw new Error("the edge's angle is 5 to 30 degrees");
  if (!within(drop.humidity, HUMIDITY)) throw new Error("the air's humidity is naught to 90 %");
  power(drop.air);
}

function power(air: Air): number {
  if (!Object.hasOwn(EXPONENT, air)) throw new Error("the air is open, bath or hole");
  return (1 + EXPONENT[air]) / 2;
}

function share(value: number, name: string): void {
  if (!within(value, [0, 1])) throw new Error(`the ${name} is a share from naught to one`);
}

function swept(air: Air, done: number): number {
  const q = power(air);
  return q === 0 ? 0 : (1 - (1 - done) ** q) ** (1 / (2 * q));
}

export function ringShare(air: Air, done: number): number {
  share(done, "time");
  return swept(air, done) ** 2;
}

export function place(air: Air, done: number, start: number): number {
  share(done, "time");
  share(start, "place");
  const q = power(air);
  if (q === 0 || done === 0) return start;
  if (done === 1) return 1;
  const u = 1 - (1 - (1 - start ** 2) ** (2 * q)) / (1 - done) ** q;
  return u <= 0 ? 1 : Math.sqrt(Math.max(0, 1 - u ** (1 / (2 * q))));
}

export function evaporation(air: Air, at: number): number {
  if (!(at >= 0 && at < 1)) throw new Error("the place is a share of the radius below one");
  power(air);
  const lam = EXPONENT[air];
  return (1 - lam) * (1 - at ** 2) ** -lam;
}

/** The engine's `_flow`: how fast the water flows outwards at `at`, in radii a drying time. */
export function flow(air: Air, at: number, done: number): number {
  const v = 1 - at ** 2;
  return (v ** -EXPONENT[air] - v) / (4 * at * (1 - done));
}

export function figures(drop: Drop, done: number): CoffeeringFigures {
  checkDrop(drop);
  const ring = ringShare(drop.air, done);
  const radius = drop.radius_mm / 1000;
  const angle = (drop.angle_deg * Math.PI) / 180;
  const missing = SATURATED * (1 - drop.humidity / 100);
  const dry = (Math.PI * DENSITY * radius ** 2 * angle) / (16 * DIFFUSION * missing);
  const near = 1 - FROM_EDGE_MM / drop.radius_mm;
  const lam = EXPONENT[drop.air];
  const level = lam > -1 ? ((1 - lam) / 2) ** (1 / (1 + lam)) : null;
  return {
    dry_s: dry,
    loss_ug_s: 4 * DIFFUSION * missing * radius * 1e9,
    volume_ul: ((Math.PI * radius ** 3 * angle) / 4) * 1e9,
    height_mm: ((drop.radius_mm * angle) / 2) * (1 - done),
    ring,
    origin_mm: drop.radius_mm * Math.sqrt(1 - swept(drop.air, done)),
    speed_um_s: done === 1 ? null : (flow(drop.air, near, done) * drop.radius_mm * 1000) / dry,
    balance: level === null ? null : Math.sqrt(1 - level),
  };
}
