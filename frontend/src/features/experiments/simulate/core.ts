/**
 * The shadow of the earth's core, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/seismic_shadow.py` — the four earths
 * in shells, a ray through them, every ray that comes up at a station, the
 * stretch where none does, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the waves run through the drawing at sixty frames a second, and
 * the station follows the hand. The rays of an earth are traced once per earth
 * and wave. A change to the model is made in Python first.
 */

import type { CoreRequest } from "@/shared/types/experiments";

export const EARTH_KM = 6371;
export const CORE_KM = 3482;
export const INNER_KM = 1217.1;
type Layer = readonly [top: number, bottom: number, p: readonly number[], s: readonly number[]];
/** The IASPEI 1991 model: top and bottom, km from the centre, and the two speeds as polynomials in r/6371. */
export const LAYERS: readonly Layer[] = [
  [6371, 6351, [5.8], [3.36]],
  [6351, 6336, [6.5], [3.75]],
  [6336, 6251, [8.78541, -0.74953], [6.706231, -2.248585]],
  [6251, 6161, [25.41389, -17.69722], [5.7502, -1.2742]],
  [6161, 5961, [30.78765, -23.25415], [15.24213, -11.08552]],
  [5961, 5711, [29.38896, -21.40656], [17.70732, -13.50652]],
  [5711, 5611, [25.96984, -16.93412], [20.7689, -16.53147]],
  [5611, 3631, [25.1486, -41.1538, 51.9932, -26.6083], [12.9303, -21.259, 27.8988, -14.108]],
  [3631, CORE_KM, [14.4947, -1.47089], [8.16616, -1.58206]],
  [CORE_KM, INNER_KM, [10.03904, 3.75665, -13.67046], [0]],
  [INNER_KM, 0, [11.24094, 0, -4.09689], [3.56454, 0, -3.45241]],
];
export const SHELL_KM = 100;
export const SKETCH_MANTLE = 10;
export const SKETCH_CORE = 8;
export const SKETCH_SHARE = 5 / 9;
export const SAMPLES = 16;
export const HALVINGS = 45;
export const CORE_RAYS = 14;
export const MANTLE_RAYS = 16;
export const LEAST_DEG = 1;
export const MOST_DEG = 180;

export const EARTHS = ["none", "liquid", "inner", "sketch"] as const;
export const WAVES = ["p", "s"] as const;
export type Earth = (typeof EARTHS)[number];
export type Wave = (typeof WAVES)[number];

/** The engine's `Listening`: which earth, which wave, how far round it the station lies. */
export type Listening = CoreRequest;

/** The engine's `Shell`: from top to bottom the speed is `a·rᵇ`, naught where a wave cannot go. */
interface Shell {
  top_km: number;
  bottom_km: number;
  a: number;
  b: number;
}

/** The engine's `Globe`: an earth for one wave, and the radii of its cores, naught where it has none. */
export interface Globe {
  shells: readonly Shell[];
  core_km: number;
  inner_km: number;
}

/** The engine's `Knee`: a point of a ray, round the earth, from its centre, after the quake. */
export interface Knee {
  angle: number;
  r_km: number;
  t_s: number;
}

type Kind = "mantle" | "core" | "bounce" | "inner";

/** The engine's `Arrival`: a ray where it comes up. */
export interface Arrival {
  p: number;
  angle_deg: number;
  t_s: number;
  least_km: number;
  kind: Kind;
}

/** The engine's `CoreFigures`. */
export interface CoreFigures {
  waves: number;
  first_s: number;
  depth_km: number;
  surface_km: number;
  shadow_from: number;
  shadow_to: number;
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

function checkListening({ earth, wave, station_deg: station }: Listening): void {
  if (!EARTHS.includes(earth)) throw new Error(`an earth is one of ${EARTHS.join(", ")}`);
  if (!WAVES.includes(wave)) throw new Error("a wave is p or s");
  if (earth === "sketch" && wave === "s") throw new Error("Lehmann's sketch gives no speed for shear waves");
  if (!(Number.isFinite(station) && station >= LEAST_DEG && station <= MOST_DEG)) {
    throw new Error("a station lies 1 to 180 degrees away");
  }
}

/** The IASPEI 1991 model's speed at `r` in its layer, km/s. */
export function speed(layer: number, r: number, wave: Wave): number {
  const x = r / EARTH_KM;
  return LAYERS[layer][wave === "p" ? 2 : 3].reduce((sum, c, k) => sum + c * x ** k, 0);
}

/** The power law through a shell's two speeds; the innermost shell keeps one speed. */
function shellOf(top: number, bottom: number, vTop: number, vBottom: number): Shell {
  if (bottom <= 0 || vTop <= 0) return { top_km: top, bottom_km: bottom, a: vTop, b: 0 };
  const b = Math.log(vTop / vBottom) / Math.log(top / bottom);
  return { top_km: top, bottom_km: bottom, a: vTop / top ** b, b };
}

/** One layer of the IASPEI 1991 model in shells of equal thickness, at most `SHELL_KM`. */
function cut(layer: number, wave: Wave): Shell[] {
  const [top, bottom] = LAYERS[layer];
  const count = Math.ceil((top - bottom) / SHELL_KM);
  const radius = (k: number) => top + ((bottom - top) * k) / count;
  return Array.from({ length: count }, (_, k) => {
    const [upper, lower] = [radius(k), radius(k + 1)];
    return shellOf(upper, lower, speed(layer, upper, wave), speed(layer, lower, wave));
  });
}

function build(earth: Earth, wave: Wave): Globe {
  if (earth === "sketch") {
    const edge = SKETCH_SHARE * EARTH_KM;
    const mantle = shellOf(EARTH_KM, edge, SKETCH_MANTLE, SKETCH_MANTLE);
    return { shells: [mantle, shellOf(edge, 0, SKETCH_CORE, SKETCH_CORE)], core_km: edge, inner_km: 0 };
  }
  const [outer, inner] = [LAYERS.length - 2, LAYERS.length - 1];
  const mantle = LAYERS.slice(0, outer).flatMap((_, i) => cut(i, wave));
  if (earth === "none") {
    const base = speed(outer - 1, CORE_KM, wave);
    return { shells: [...mantle, shellOf(CORE_KM, 0, base, base)], core_km: 0, inner_km: 0 };
  }
  if (earth === "liquid") {
    const last = speed(outer, INNER_KM, wave);
    return {
      shells: [...mantle, ...cut(outer, wave), shellOf(INNER_KM, 0, last, last)],
      core_km: CORE_KM,
      inner_km: 0,
    };
  }
  return { shells: [...mantle, ...cut(outer, wave), ...cut(inner, wave)], core_km: CORE_KM, inner_km: INNER_KM };
}

const globes = new Map<string, Globe>();

/** The shells of one earth for one wave; built once each. */
export function globeOf(earth: Earth, wave: Wave): Globe {
  const key = `${earth} ${wave}`;
  const known = globes.get(key) ?? build(earth, wave);
  globes.set(key, known);
  return known;
}

/** `u = r/v`, the largest ray parameter that still gets to `r`. */
const slowness = (shell: Shell, r: number): number => r / (shell.a * r ** shell.b);

/** A ray's way down, to where it turns, bounces or ends; and whether it comes up again. */
function leg(globe: Globe, p: number): [Knee[], boolean] {
  let angle = 0;
  let t = 0;
  const knees: Knee[] = [{ angle: 0, r_km: EARTH_KM, t_s: 0 }];
  for (const shell of globe.shells) {
    if (shell.a <= 0) return [knees, false];
    const above = slowness(shell, shell.top_km);
    if (above <= p) return [knees, true];
    const k = 1 - shell.b;
    const turn = Math.acos(p / above) / k;
    const rise = Math.sqrt(above * above - p * p) / k;
    const below = shell.bottom_km > 0 ? slowness(shell, shell.bottom_km) : 0;
    if (below <= p) {
      const deepest = p <= 0 ? 0 : (p * shell.a) ** (1 / k);
      knees.push({ angle: angle + turn, r_km: deepest, t_s: t + rise });
      return [knees, true];
    }
    angle += turn - Math.acos(p / below) / k;
    t += rise - Math.sqrt(below * below - p * p) / k;
    knees.push({ angle, r_km: shell.bottom_km, t_s: t });
  }
  return [knees, true];
}

/** A whole ray, down and up again, or down to where it ends. */
export function ray(globe: Globe, p: number): Knee[] {
  const [down, rises] = leg(globe, p);
  if (!rises) return down;
  const last = down[down.length - 1];
  const up = down.slice(0, -1).reverse();
  return [...down, ...up.map((k) => ({ angle: 2 * last.angle - k.angle, r_km: k.r_km, t_s: 2 * last.t_s - k.t_s }))];
}

function kindOf(globe: Globe, least: number): Kind {
  if (least >= globe.core_km) return "mantle";
  if (globe.inner_km <= 0 || least > globe.inner_km) return "core";
  return least === globe.inner_km ? "bounce" : "inner";
}

/** Where the ray comes up and when, or nothing if it ends below. */
function land(globe: Globe, p: number): Arrival | null {
  const [down, rises] = leg(globe, p);
  if (!rises) return null;
  const last = down[down.length - 1];
  const kind = kindOf(globe, last.r_km);
  return { p, angle_deg: degrees(2 * last.angle), t_s: 2 * last.t_s, least_km: last.r_km, kind };
}

/** The ray parameters at which a ray meets a jump of the speed at its deepest. */
function breaksOf(globe: Globe): number[] {
  const found = new Set([0, slowness(globe.shells[0], globe.shells[0].top_km)]);
  for (let i = 0; i + 1 < globe.shells.length; i += 1) {
    const [upper, lower] = [globe.shells[i], globe.shells[i + 1]];
    if (upper.a <= 0) break;
    const above = slowness(upper, upper.bottom_km);
    const below = lower.a > 0 ? slowness(lower, lower.top_km) : 0;
    if (Math.abs(above - below) > 1e-6 * above) {
      found.add(above);
      found.add(below);
    }
  }
  return [...found].sort((a, b) => a - b);
}

function sample(globe: Globe): Arrival[][] {
  const runs: Arrival[][] = [];
  const breaks = breaksOf(globe);
  for (let i = 0; i + 1 < breaks.length; i += 1) {
    const [lo, hi] = [breaks[i], breaks[i + 1]];
    for (let k = 0; k <= SAMPLES; k += 1) {
      const share = (1 - Math.cos((Math.PI * k) / SAMPLES)) / 2;
      // A hair inside the interval: at the break itself a ray belongs to both sides.
      const p = lo + (hi - lo) * Math.min(Math.max(share, lo > 0 ? 1e-9 : 0), 1 - 1e-9);
      const up = land(globe, p);
      if (!up) continue;
      const run = runs.at(-1);
      if (run && run[run.length - 1].kind === up.kind) run.push(up);
      else runs.push([up]);
    }
  }
  return runs;
}

const sampled = new WeakMap<Globe, Arrival[][]>();

/** The rays that come up, from the steepest on, in runs of one kind each; traced once per globe. */
export function branches(globe: Globe): Arrival[][] {
  const known = sampled.get(globe) ?? sample(globe);
  sampled.set(globe, known);
  return known;
}

/** The ray between two sampled ones that comes up at `target`, by halving. */
function between(globe: Globe, a: Arrival, b: Arrival, target: number): Arrival {
  let [lo, hi, found] = [a.p, b.p, a];
  const rising = b.angle_deg > a.angle_deg;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = land(globe, (lo + hi) / 2);
    if (!middle) break;
    found = middle;
    if (found.angle_deg < target === rising) lo = found.p;
    else hi = found.p;
  }
  return found;
}

/** Every ray that comes up at the station, the first to arrive first. */
export function arrivals(globe: Globe, station: number): Arrival[] {
  const found: Arrival[] = [];
  for (const target of new Set([station, 360 - station])) {
    for (const run of branches(globe)) {
      for (let i = 0; i + 1 < run.length; i += 1) {
        const [a, b] = [run[i], run[i + 1]];
        const [least, most] = [Math.min(a.angle_deg, b.angle_deg), Math.max(a.angle_deg, b.angle_deg)];
        if (least <= target && target < most) found.push(between(globe, a, b, target));
        else if (a.angle_deg === target) found.push(a);
      }
    }
  }
  return found.sort((a, b) => a.t_s - b.t_s);
}

/** The nearest a run of rays comes up to the quake: the least of its samples, or the turn between two. */
function nearestOf(globe: Globe, run: readonly Arrival[]): number {
  const angles = run.map((up) => up.angle_deg);
  let least = Math.min(...angles);
  const k = angles.indexOf(least);
  if (k === 0 || k === run.length - 1) return least;
  let [lo, hi] = [run[k - 1].p, run[k + 1].p];
  for (let i = 0; i < HALVINGS; i += 1) {
    const [a, b] = [land(globe, lo + (hi - lo) / 3), land(globe, hi - (hi - lo) / 3)];
    if (!a || !b) break;
    least = Math.min(least, a.angle_deg, b.angle_deg);
    if (a.angle_deg < b.angle_deg) hi = b.p;
    else lo = a.p;
  }
  return least;
}

/** The stretch of the surface, in degrees from the quake, where no ray comes up. */
export function shadow(globe: Globe): [number, number] | null {
  const reach = branches(globe)
    .map((run) => [nearestOf(globe, run), Math.max(...run.map((up) => up.angle_deg))] as const)
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let reached = 0;
  for (const [nearest, farthest] of reach) {
    if (nearest > reached + 1) return [reached, Math.min(nearest, 180)];
    reached = Math.max(reached, farthest);
  }
  return reached < 179 ? [reached, 180] : null;
}

/** The ray parameters of the rays drawn, evenly on either side of the one that grazes the
 *  core, the same for an earth without one. */
export function fan(globe: Globe): number[] {
  const edge = globe.shells.find((s) => s.bottom_km <= (globe.core_km || CORE_KM)) ?? globe.shells[0];
  const crust = globe.shells.find((s) => s.top_km === LAYERS[2][0]) ?? globe.shells[0];
  const grazing = slowness(edge, edge.bottom_km);
  const rest = slowness(crust, crust.top_km) - grazing;
  return [
    ...Array.from({ length: CORE_RAYS }, (_, k) => (grazing * (k + 0.5)) / CORE_RAYS),
    ...Array.from({ length: MANTLE_RAYS }, (_, k) => grazing + (rest * (k + 0.5)) / MANTLE_RAYS),
  ];
}

/** The page's figures. */
export function figures(listening: Listening): CoreFigures {
  checkListening(listening);
  const globe = globeOf(listening.earth, listening.wave);
  const found = arrivals(globe, listening.station_deg);
  const dark = shadow(globe);
  return {
    waves: found.length,
    first_s: found.length > 0 ? found[0].t_s : 0,
    depth_km: found.length > 0 ? EARTH_KM - found[0].least_km : 0,
    surface_km: EARTH_KM * radians(listening.station_deg),
    shadow_from: dark ? dark[0] : 0,
    shadow_to: dark ? dark[1] : 0,
  };
}
