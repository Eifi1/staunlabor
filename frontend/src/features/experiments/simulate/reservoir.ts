/**
 * The lake for a battery, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/pumped_storage.py`: what a cubic metre
 * holds, the pipe's friction, the town's day in steps of five minutes, the
 * lake it needs and the page's figures. Held to the engine by `simulate.test.ts`.
 *
 * Why here: the day is worked out anew with every move of a slider, and drawn
 * frame by frame. The page's start comes with the defaults. A change to the
 * model is made in Python first.
 */

export const G0 = 9.80665;
export const RHO = 1000;
export const MACHINE = 0.9;
export const ROUGH_M = 0.0005;
export const LENGTHS = 3;
export const HOUSEHOLD_KWH = 4500;
export const CAR_KWH = 50;
export const STEPS = 288;
export const SLOW = 0.25;
export const SLOW_H = 16;
export const FAST = 0.15;
export const FAST_H = 7.5;
export const RISE_H = 6;
export const SET_H = 18;
export const SOURCES: readonly string[] = ["sun", "steady"];
export const HALVINGS = 60;

/** What generates the electricity: the sun, or a plant that runs round the clock. */
export type Supply = "sun" | "steady";

/** The engine's `Works`: the town, what is generated over its use and by what, the upper lake, the head,
 *  the pipe, how full the lake is at midnight. */
export interface Works {
  homes: number;
  supply: number;
  source: Supply;
  volume_mm3: number;
  head_m: number;
  pipe_m: number;
  fill: number;
}

/** The engine's `Day`: the water at every step's start and at midnight, and every step's flow and MW. */
export interface Day {
  water: number[];
  flow: number[];
  used: number[];
  made: number[];
  missing: number[];
  spilled: number[];
}

/** The engine's `ReservoirFigures`. */
export interface ReservoirFigures {
  m3_kwh: number;
  lake_gwh: number;
  lake_homes: number;
  used_gwh: number;
  pumped_gwh: number;
  given_gwh: number;
  missing_gwh: number;
  spilled_gwh: number;
  end_fill: number;
  cycle: number | null;
  needed_mm3: number;
  enough: number | null;
  most_mw: number;
  most_flow: number;
}

const within = (x: number, least: number, most: number) => Number.isFinite(x) && x >= least && x <= most;
const total = (values: readonly number[]) => values.reduce((sum, v) => sum + v, 0);
const largest = (values: readonly number[]) => values.reduce((most, v) => Math.max(most, v), -Infinity);
const least = (values: readonly number[]) => values.reduce((low, v) => Math.min(low, v), Infinity);

/** The engine's `Works.__post_init__`: the same bounds, the same refusals. */
function check(w: Works): void {
  if (!within(w.homes, 1_000, 10_000_000)) throw new Error("a town has a thousand to ten million households");
  if (!within(w.supply, 0, 3)) throw new Error("naught to three times the use is generated");
  if (!SOURCES.includes(w.source)) throw new Error(`the source is one of ${SOURCES.join(", ")}`);
  if (!within(w.volume_mm3, 0.01, 1000)) throw new Error("the lake holds 0.01 to 1000 million cubic metres");
  if (!within(w.head_m, 10, 2000)) throw new Error("the head is 10 to 2000 m");
  if (!within(w.pipe_m, 0.5, 20)) throw new Error("the pipe is 0.5 to 20 m wide");
  if (!within(w.fill, 0, 1)) throw new Error("the lake is empty to full");
}

/** What a cubic metre gives back from `headM` up, the pipe's friction aside. */
export const kwhPerM3 = (headM: number): number => (MACHINE * RHO * G0 * headM) / 3.6e6;

/** Darcy's `f` for a rough wall at a Reynolds number without bound (Colebrook–White). */
const frictionFactor = (pipeM: number): number => (-2 * Math.log10(ROUGH_M / (3.7 * pipeM))) ** -2;

/** `k` in `h = k·Q²`, s²/m⁵: Darcy–Weisbach with `v = Q/(π·D²/4)`. */
function pipeK(pipeM: number, lengthM: number): number {
  const area = (Math.PI * pipeM ** 2) / 4;
  return (frictionFactor(pipeM) * lengthM) / pipeM / (2 * G0 * area ** 2);
}

const kOf = (w: Works): number => pipeK(w.pipe_m, LENGTHS * w.head_m);

/** What `flow` m³/s give on their way down. */
function turbineMw(headM: number, k: number, flow: number): number {
  return (MACHINE * RHO * G0 * flow * (headM - k * flow * flow)) / 1e6;
}

/** What `flow` m³/s take on their way up. */
function pumpMw(headM: number, k: number, flow: number): number {
  return (RHO * G0 * flow * (headM + k * flow * flow)) / MACHINE / 1e6;
}

/** The flow that gives the most: `k·Q² = H/3`. */
const mostFlow = (headM: number, k: number): number => Math.sqrt(headM / (3 * k));

/** The flow that takes (`up`) or gives `mw`, at most {@link mostFlow}: halving the interval. */
function flowFor(headM: number, k: number, mw: number, up: boolean): number {
  let low = 0;
  let high = mostFlow(headM, k);
  const power = up ? pumpMw : turbineMw;
  if (power(headM, k, high) <= mw) return high;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (low + high) / 2;
    if (power(headM, k, mid) < mw) low = mid;
    else high = mid;
  }
  return high;
}

const meanMw = (homes: number): number => (homes * HOUSEHOLD_KWH) / 8760 / 1000;

/** The town's use at `hour` over its mean (assumed); it averages one over the day. */
function shareUsed(hour: number): number {
  const slow = SLOW * Math.cos((2 * Math.PI * (hour - SLOW_H)) / 24);
  return 1 + slow + FAST * Math.cos((2 * Math.PI * (hour - FAST_H)) / 12);
}

/** What is generated at `hour` over its mean of the day. */
function supplyShare(source: Supply, hour: number): number {
  if (source === "steady") return 1;
  if (!(RISE_H < hour && hour < SET_H)) return 0;
  return Math.PI * Math.sin((Math.PI * (hour - RISE_H)) / (SET_H - RISE_H));
}

/** The town's day from midnight. `endless`: a lake that neither runs dry nor over, to see how much one needs. */
export function day(w: Works, endless = false): Day {
  check(w);
  const [mean, k, head] = [meanMw(w.homes), kOf(w), w.head_m];
  const seconds = 86_400 / STEPS;
  const volume = w.volume_mm3 * 1e6;
  let water = w.fill * volume;
  const out: Day = { water: [water / 1e6], flow: [], used: [], made: [], missing: [], spilled: [] };
  for (let i = 0; i < STEPS; i++) {
    const hour = ((i + 0.5) * 24) / STEPS;
    const used = mean * shareUsed(hour);
    const made = w.supply * mean * supplyShare(w.source, hour);
    const over = made - used;
    let [flow, missing, spilled] = [0, 0, 0];
    if (over >= 0) {
      const room = endless ? Infinity : Math.max(0, volume - water) / seconds;
      flow = Math.min(room, flowFor(head, k, over, true));
      spilled = Math.max(0, over - pumpMw(head, k, flow));
    } else {
      const left = endless ? Infinity : Math.max(0, water) / seconds;
      flow = -Math.min(left, flowFor(head, k, -over, false));
      missing = Math.max(0, -over - turbineMw(head, k, -flow));
    }
    water += flow * seconds;
    if (!endless) water = Math.min(volume, Math.max(0, water));
    out.water.push(water / 1e6);
    out.flow.push(flow);
    out.used.push(used);
    out.made.push(made);
    out.missing.push(missing);
    out.spilled.push(spilled);
  }
  return out;
}

/** How far an endless lake falls below its level at midnight and rises above it in the day, millions of m³. */
function swing(w: Works): [number, number] {
  const { water } = day(w, true);
  return [water[0] - least(water), largest(water) - water[0]];
}

/** The least that must be generated, over the use, for an endless lake to serve the whole day and end it no
 *  lower than it began; `null` where the pipe is too narrow for that. */
function enoughSupply(w: Works): number | null {
  const closes = (supply: number) => {
    const d = day({ ...w, supply }, true);
    return d.water[STEPS] >= d.water[0] && largest(d.missing) === 0;
  };
  let [low, high] = [0, 3];
  if (!closes(high)) return null;
  for (let i = 0; i < 20; i++) {
    const mid = (low + high) / 2;
    if (closes(mid)) high = mid;
    else low = mid;
  }
  return high;
}

/** The same town and pipe with just enough generated and a lake just large enough, rounded up to hundredths;
 *  `null` where the pipe is too narrow. */
export function fitted(w: Works): Works | null {
  const supply = enoughSupply(w);
  if (supply === null) return null;
  const enough = { ...w, supply: Math.ceil(100 * supply) / 100 };
  const [below, above] = swing(enough);
  const volume = Math.ceil(102 * (below + above)) / 100;
  return { ...enough, volume_mm3: volume, fill: Math.ceil((100 * below) / volume) / 100 };
}

/** The page's numbers for `w` and its day. */
export function figures(w: Works, d: Day = day(w)): ReservoirFigures {
  const k = kOf(w);
  const gwh = 24 / STEPS / 1000;
  const up = d.flow.filter((q) => q > 0);
  const down = d.flow.filter((q) => q < 0).map((q) => -q);
  const pumped = total(up.map((q) => pumpMw(w.head_m, k, q))) * gwh;
  const given = total(down.map((q) => turbineMw(w.head_m, k, q))) * gwh;
  const full = w.volume_mm3 * kwhPerM3(w.head_m);
  const flow = mostFlow(w.head_m, k);
  return {
    m3_kwh: kwhPerM3(w.head_m),
    lake_gwh: full,
    lake_homes: (full * 1e6) / (HOUSEHOLD_KWH / 365),
    used_gwh: total(d.used) * gwh,
    pumped_gwh: pumped,
    given_gwh: given,
    missing_gwh: total(d.missing) * gwh,
    spilled_gwh: total(d.spilled) * gwh,
    end_fill: d.water[STEPS] / w.volume_mm3,
    cycle: up.length > 0 && down.length > 0 ? given / total(down) / (pumped / total(up)) : null,
    needed_mm3: total(swing(w)),
    enough: enoughSupply(w),
    most_mw: turbineMw(w.head_m, k, flow),
    most_flow: flow,
  };
}
