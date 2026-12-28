/**
 * Why the hare does not sink in, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/snowshoe_pressure.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the reader makes the soles larger and the snow denser, and the walker sinks or rises at once. No time loop: it stands.
 * Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

/** One g/cm² as a pressure, kPa. */
export const KPA = 0.0980665;
const SHOES_KPA = 17.0;
/** How many times larger than flat shoes the soles of snowshoes are. */
export const SNOWSHOES = 4.9;
/** The hare's load, g/cm². */
export const HARE = 23.0;
/** Each walker's mass over the area of all its soles, g/cm². */
export const LOADS = {
  person: SHOES_KPA / KPA,
  lynx: 25.9,
  coyote: 160.0,
  wolf: 180.0,
  caribou: 190.0,
  deer: 490.0,
  moose: 650.0,
};
/** Two that press harder still, kPa. */
export const HEAVY_KPA = { elephant: 240.0, stiletto: 3250.0 };
type Range = readonly [number, number, number];
/** From what density on an animal hardly sinks, measured: the value and its 95 % range, kg/m³. */
export const MEASURED: { coyote: Range; wolf: Range; caribou: Range; deer: Range; moose: Range } = {
  coyote: [220.0, 200.0, 230.0],
  wolf: [270.0, 240.0, 300.0],
  caribou: [360.0, 280.0, 430.0],
  deer: [300.0, 240.0, 370.0],
  moose: [410.0, 380.0, 450.0],
};

const FRESH = [6.67, 10.24] as const;
const SETTLED = [3.55e4, 3.92] as const;
const FRESH_TO = 150.0;
const SETTLED_FROM = 200.0;
const DENSITY = [50.0, 400.0] as const;
const DEPTH_CM = [10.0, 100.0] as const;
const SOLE = [1.0, 6.0] as const;

export type Walker = keyof typeof LOADS;

/** The engine's `Walk`: who steps on the snow, how many times larger its soles are, the snow's density, kg/m³, and depth, cm. */
export interface Walk {
  walker: Walker;
  sole: number;
  density: number;
  depth_cm: number;
}

/** The engine's `SnowshoeFigures`. */
export interface SnowshoeFigures {
  load: number;
  kpa: number;
  strength: number;
  carries: number;
  sink_cm: number;
  hare_cm: number;
  sole_needed: number;
}

const within = (value: number, [lo, hi]: readonly [number, number]) => value >= lo && value <= hi;

/** What the engine's `Walk` refuses. */
function check({ walker, sole, density, depth_cm }: Walk): void {
  if (!Object.hasOwn(LOADS, walker)) throw new Error("nobody of that name walks here");
  if (!within(sole, SOLE)) throw new Error("the soles are 1 to 6 times as large");
  if (!within(density, DENSITY)) throw new Error("the snow weighs 50 to 400 kg a cubic metre");
  if (!within(depth_cm, DEPTH_CM)) throw new Error("the snow lies 10 to 100 cm deep");
}

const fresh = (density: number) => FRESH[0] * Math.exp((FRESH[1] * density) / 1000);
const settled = (density: number) => SETTLED[0] * (density / 1000) ** SETTLED[1];
const bend = () => Math.log(settled(SETTLED_FROM) / fresh(FRESH_TO)) / Math.log(SETTLED_FROM / FRESH_TO);

/** What snow of this density, kg/m³, carries before it gives way, g/cm². */
function strength(density: number): number {
  if (density <= FRESH_TO) return fresh(density);
  if (density >= SETTLED_FROM) return settled(density);
  return fresh(FRESH_TO) * (density / FRESH_TO) ** bend();
}

/** The density, kg/m³, from which snow carries `load`, g/cm². */
export function carries(load: number): number {
  if (load >= settled(SETTLED_FROM)) return 1000 * (load / SETTLED[0]) ** (1 / SETTLED[1]);
  const low = fresh(FRESH_TO);
  if (load >= low) return FRESH_TO * (load / low) ** (1 / bend());
  return Math.max(0, (1000 * Math.log(load / FRESH[0])) / FRESH[1]);
}

/** How far a sole with `load` goes down into `depthCm` of snow. */
export function sinkCm(load: number, density: number, depthCm: number): number {
  const dense = carries(load);
  return density >= dense ? 0 : depthCm * (1 - density / dense);
}

export function figures(walk: Walk): SnowshoeFigures {
  check(walk);
  const load = LOADS[walk.walker] / walk.sole;
  const carried = strength(walk.density);
  return {
    load,
    kpa: KPA * load,
    strength: carried,
    carries: carries(load),
    sink_cm: sinkCm(load, walk.density, walk.depth_cm),
    hare_cm: sinkCm(HARE, walk.density, walk.depth_cm),
    sole_needed: LOADS[walk.walker] / carried,
  };
}
