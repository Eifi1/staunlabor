/**
 * The squid as a rocket, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/squid_jet.py` — the squeeze, the
 * refill, the glide and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the whole swim is worked out again at every slider step, for the drawing and the curve alike. Not ported: the page's swim, which
 * comes with the defaults. A change to the model is made in Python first.
 */

export const BODY_KG = 0.35;
const SEA_KG_M3 = 1025;
const SLENDER = 5;
const ALONG = 0.1;
const G0 = 9.80665;
export const SQUEEZE_S = 0.2;
export const CYCLE_S = 0.5;
export const WATCH_S = 3;
const STEPS = 600;

/** The engine's `Swim`: the water taken in, by the body's mass, the jet's speed, m/s, the drag coefficient, and how many squeezes. */
export interface Swim {
  water: number;
  jet_m_s: number;
  drag: number;
  jets: number;
}

/** The engine's `Moment`. */
export interface Moment {
  t_s: number;
  way_m: number;
  speed_m_s: number;
  load_kg: number;
}

/** The engine's `SwimFigures`. */
export interface SwimFigures {
  length_m: number;
  top_m_s: number;
  top_lengths: number;
  second_lengths: number;
  end_lengths: number;
  thrust_n: number;
  thrust_weights: number;
  work_j: number;
  kept: number;
  efficiency: number;
}

const BOUNDS: readonly (readonly [keyof Swim, number, number])[] = [
  ["water", 0.1, 1],
  ["jet_m_s", 1, 12],
  ["drag", 0, 0.5],
  ["jets", 1, 6],
];

/** The engine's `Swim.__post_init__`: the same bounds, the same refusals. */
function checkSwim(swim: Swim): void {
  for (const [name, lowest, highest] of BOUNDS) {
    if (!(swim[name] >= lowest && swim[name] <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
  }
  if (!Number.isInteger(swim.jets)) throw new Error("jets must be a whole number");
}

/** The spheroid's length: `V = π·L·(L/5)²/6`. */
function lengthM(): number {
  return ((6 * SLENDER ** 2 * BODY_KG) / (Math.PI * SEA_KG_M3)) ** (1 / 3);
}

/** What the squid takes in at `t`, kg/s (negative: throws out), and what it carries, kg. */
function flowAt(swim: Swim, t: number): [number, number] {
  const full = swim.water * BODY_KG;
  const since = t - CYCLE_S * Math.floor(t / CYCLE_S);
  if (t >= swim.jets * CYCLE_S) return [0, full];
  if (since < SQUEEZE_S) return [-full / SQUEEZE_S, full * (1 - since / SQUEEZE_S)];
  const refill = CYCLE_S - SQUEEZE_S;
  return [full / refill, (full * (since - SQUEEZE_S)) / refill];
}

/** dv/dt, m/s²: the jet's push or the taken-in water's share, less the drag, by all that moves along. */
function gain(swim: Swim, flow: number, load: number, speed: number): number {
  const push = flow < 0 ? -flow * swim.jet_m_s : -flow * speed;
  const held = ((0.75 * swim.drag * (BODY_KG + load)) / lengthM()) * speed * speed;
  return (push - held) / (BODY_KG * (1 + ALONG) + load);
}

/** The squid from rest, full of water, over `WATCH_S`, one moment a step. */
export function swimPath(swim: Swim): Moment[] {
  checkSwim(swim);
  const step = WATCH_S / STEPS;
  let way = 0;
  let speed = 0;
  const path: Moment[] = [{ t_s: 0, way_m: way, speed_m_s: speed, load_kg: swim.water * BODY_KG }];
  for (let k = 0; k < STEPS; k++) {
    // The phase is asked in the step's middle: at its ends it may change.
    const [flow, middle] = flowAt(swim, (k + 0.5) * step);
    const half = step / 2;
    const k1 = gain(swim, flow, middle - flow * half, speed);
    const k2 = gain(swim, flow, middle, speed + half * k1);
    const k3 = gain(swim, flow, middle, speed + half * k2);
    const k4 = gain(swim, flow, middle + flow * half, speed + step * k3);
    way += step * (speed + (step * (k1 + k2 + k3)) / 6);
    speed += (step * (k1 + 2 * k2 + 2 * k3 + k4)) / 6;
    // Empty is naught, not a rounding below it.
    path.push({ t_s: (k + 1) * step, way_m: way, speed_m_s: speed, load_kg: Math.max(0, middle + flow * half) });
  }
  return path;
}

/** One squeeze with as much work in the jet, but `water` thrown: `½·w·u²` stays. */
export function sameWork(swim: Swim, water: number): Swim {
  return { water, jet_m_s: swim.jet_m_s * Math.sqrt(swim.water / water), drag: swim.drag, jets: 1 };
}

/** The page's numbers for `swim`. */
export function figures(swim: Swim): SwimFigures {
  const path = swimPath(swim);
  const long = lengthM();
  const top = Math.max(...path.map((m) => m.speed_m_s));
  const thrown = swim.water * BODY_KG;
  const work = (thrown * swim.jet_m_s ** 2) / 2;
  const thrust = (thrown / SQUEEZE_S) * swim.jet_m_s;
  const first = path[Math.round((STEPS * SQUEEZE_S) / WATCH_S)].speed_m_s;
  return {
    length_m: long,
    top_m_s: top,
    top_lengths: top / long,
    second_lengths: path[Math.round(STEPS / WATCH_S)].way_m / long,
    end_lengths: path[path.length - 1].way_m / long,
    thrust_n: thrust,
    thrust_weights: thrust / (BODY_KG * G0),
    work_j: work,
    kept: (BODY_KG * first ** 2) / 2 / work,
    efficiency: (2 * top * swim.jet_m_s) / (top ** 2 + swim.jet_m_s ** 2),
  };
}

/** For the drawings and the sentence, no part of the engine: what the squid is doing at `t`, and its place between two steps. */
export type Phase = "squeeze" | "refill" | "glide";

export function phaseAt(swim: Swim, t: number): Phase {
  if (t >= swim.jets * CYCLE_S) return "glide";
  return t - CYCLE_S * Math.floor(t / CYCLE_S) < SQUEEZE_S ? "squeeze" : "refill";
}

export function momentAt(path: readonly Moment[], t: number): Moment {
  const at = (Math.min(Math.max(t, 0), WATCH_S) / WATCH_S) * STEPS;
  const k = Math.min(Math.floor(at), STEPS - 1);
  const [a, b] = [path[k], path[k + 1]];
  const mix = (key: keyof Moment) => a[key] + (at - k) * (b[key] - a[key]);
  return { t_s: mix("t_s"), way_m: mix("way_m"), speed_m_s: mix("speed_m_s"), load_kg: mix("load_kg") };
}
