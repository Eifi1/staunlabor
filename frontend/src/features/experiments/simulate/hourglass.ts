/**
 * An hourglass on a scale (the page `hourglass`), in the browser: a line-for-line
 * port of `backend/staunlabor/domain/experiments/hourglass_weight.py` — the page's
 * figures, and the sand and the scale at any moment — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the glass runs at 60 frames a second and the sliders move the drawings
 * at once. Closed forms, no time loop. Not ported: the page's start, which comes with
 * the defaults, and what the source's scale showed, which only the prose names. A
 * change to the model is made in Python first.
 */

export const G0 = 9.80665;
export const RIG_KG_S = 0.69;
export const RIG_HOLE_M = 0.01;
export const BRONZE_KG_M3 = 5230.0;
export const SAND_KG_M3 = 1600.0;
export const HOLE_C = RIG_KG_S / (Math.sqrt(G0) * BRONZE_KG_M3 * (Math.PI * RIG_HOLE_M ** 2) ** 1.25);
export const RADIUS_LEAST = 0.01;
export const RADIUS_MOST = 0.1;
export const HEIGHT_LEAST = 0.03;
export const HEIGHT_MOST = 0.5;
export const FILL_LEAST = 0.05;
export const FILL_MOST = 0.9;
export const DENSITY_LEAST = 500.0;
export const DENSITY_MOST = 10_000.0;
export const RUN_LEAST = 1.0;
export const RUN_MOST = 3600.0;

type Stage = "start" | "flow" | "end" | "rest";

/** The engine's `Glass`: both chambers' radius and height, how much of the lower one the sand
 *  fills in the end, the sand's density as it lies, how long the upper one runs. */
export interface Glass {
  radius_m: number;
  height_m: number;
  fill: number;
  density: number;
  run_s: number;
}

/** The engine's `TIMER`: a kitchen glass of three minutes, its measures assumed. */
export const TIMER: Glass = { radius_m: 0.0125, height_m: 0.05, fill: 0.5, density: SAND_KG_M3, run_s: 180 };

/** The engine's `Figures`. */
export interface HourglassFigures {
  sand_kg: number;
  flow_kg_s: number;
  hole_m: number;
  sink_m_s: number;
  leave_m_s: number;
  land_m_s: number;
  first_s: number;
  empty_s: number;
  over_s: number;
  air_kg: number;
  dip_n: number;
  flow_n: number;
  peak_n: number;
  kick_ns: number;
  dip_ns: number;
  flow_ns: number;
  peak_ns: number;
}

/** The engine's `Moment`: the scale's difference to the weight at rest, its three parts, and the sand. */
export interface Moment {
  stage: Stage;
  excess_n: number;
  air_n: number;
  neck_n: number;
  land_n: number;
  upper_kg: number;
  air_kg: number;
  lower_kg: number;
  upper_m: number;
  lower_m: number;
  top_m: number;
  foot_m: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

const sectionM2 = (g: Glass) => Math.PI * g.radius_m ** 2;
const sandKg = (g: Glass) => g.density * sectionM2(g) * g.fill * g.height_m;
const holeM2 = (g: Glass) => (sandKg(g) / g.run_s / (HOLE_C * Math.sqrt(G0) * g.density)) ** 0.8;

/** The engine's `Glass.__post_init__`: the same bounds, the same refusals. */
function checkGlass(g: Glass): void {
  if (!within(g.radius_m, RADIUS_LEAST, RADIUS_MOST)) throw new Error("a chamber's radius is 0.01 to 0.1 metres");
  if (!within(g.height_m, HEIGHT_LEAST, HEIGHT_MOST)) throw new Error("a chamber is 0.03 to 0.5 metres high");
  if (!within(g.fill, FILL_LEAST, FILL_MOST)) throw new Error("the sand fills 0.05 to 0.9 of a chamber");
  if (!within(g.density, DENSITY_LEAST, DENSITY_MOST)) {
    throw new Error("the sand has 500 to 10000 kilograms a cubic metre");
  }
  if (!within(g.run_s, RUN_LEAST, RUN_MOST)) throw new Error("the glass runs for 1 to 3600 seconds");
  if (holeM2(g) >= sectionM2(g)) throw new Error("the hole is as wide as the chamber");
}

/** The engine's `_speeds`: F, w and v₀. */
function speeds(g: Glass): [number, number, number] {
  const flow = sandKg(g) / g.run_s;
  return [flow, (g.fill * g.height_m) / g.run_s, flow / (g.density * holeM2(g))];
}

/** The engine's `_landing`: how fast the grains land that land at `timeS`. */
function landing(g: Glass, timeS: number): number {
  const [, sink, leave] = speeds(g);
  return sink + Math.sqrt((leave - sink) ** 2 + 2 * G0 * (g.height_m - sink * timeS));
}

/** The engine's `_times`: when the first and the last grain land. */
function times(g: Glass): [number, number] {
  const leave = speeds(g)[2];
  const first = (Math.sqrt(leave ** 2 + 2 * G0 * g.height_m) - leave) / G0;
  const left = g.height_m * (1 - g.fill);
  return [first, g.run_s + (Math.sqrt(leave ** 2 + 2 * G0 * left) - leave) / G0];
}

/** The engine's `moment` once the last grain lies. */
function atRest(g: Glass): Moment {
  const depth = g.fill * g.height_m;
  const gap = g.height_m - depth;
  return {
    stage: "rest",
    excess_n: 0,
    air_n: 0,
    neck_n: 0,
    land_n: 0,
    upper_kg: 0,
    air_kg: 0,
    lower_kg: sandKg(g),
    upper_m: 0,
    lower_m: depth,
    top_m: gap,
    foot_m: gap,
  };
}

/** The engine's `moment`: the sand and the scale `timeS` after the hole was opened. */
export function moment(g: Glass, timeS: number): Moment {
  checkGlass(g);
  if (!within(timeS, 0, Infinity)) throw new Error("time runs on from the opening");
  const [flow, sink, leave] = speeds(g);
  const [first, over] = times(g);
  if (timeS >= over) return atRest(g);
  const whole = sandKg(g);
  const running = timeS < g.run_s;
  const since = running ? 0 : timeS - g.run_s;
  const fastestTop = leave + G0 * since;
  let speed = leave + G0 * timeS;
  let foot = leave * timeS + (G0 * timeS ** 2) / 2;
  let lower = 0;
  let land = 0;
  if (timeS >= first) {
    speed = landing(g, timeS);
    foot = (speed ** 2 - leave ** 2) / (2 * G0);
    lower = Math.max(0, g.height_m - foot);
    land = flow * (speed + (sink * speed) / (speed - sink));
  }
  const missing = -flow * (speed - fastestTop);
  const neck = running ? -flow * (leave - sink) : 0;
  const upper = running ? whole - flow * timeS : 0;
  const air = -missing / G0;
  return {
    stage: timeS < first ? "start" : running ? "flow" : "end",
    excess_n: missing + neck + land,
    air_n: missing,
    neck_n: neck,
    land_n: land,
    upper_kg: upper,
    air_kg: air,
    lower_kg: whole - upper - air,
    upper_m: running ? sink * (g.run_s - timeS) : 0,
    lower_m: lower,
    top_m: leave * since + (G0 * since ** 2) / 2,
    foot_m: foot,
  };
}

/** The engine's `figures`: the page's numbers. */
export function figures(g: Glass): HourglassFigures {
  checkGlass(g);
  const [flow, sink, leave] = speeds(g);
  const [first, over] = times(g);
  const whole = sandKg(g);
  const land = landing(g, first);
  const last = landing(g, over);
  const kick = whole * sink;
  const landed = (whole - flow * first) * sink + flow * g.height_m;
  const emptied = (flow * (landing(g, g.run_s) ** 2 - leave ** 2)) / (2 * G0);
  return {
    sand_kg: whole,
    flow_kg_s: flow,
    hole_m: 2 * Math.sqrt(holeM2(g) / Math.PI),
    sink_m_s: sink,
    leave_m_s: leave,
    land_m_s: land,
    first_s: first,
    empty_s: g.run_s,
    over_s: over,
    air_kg: flow * first,
    dip_n: -flow * (land - sink),
    flow_n: moment(g, (first + g.run_s) / 2).excess_n,
    peak_n: flow * (last + (sink * last) / (last - sink)),
    kick_ns: kick,
    dip_ns: landed - kick,
    flow_ns: landed - emptied,
    peak_ns: emptied,
  };
}
