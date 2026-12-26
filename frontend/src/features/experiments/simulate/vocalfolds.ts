/**
 * The vocal folds, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/vocal_folds.py`, held to it by
 * `simulate.test.ts`.
 *
 * Why here: the page steps the folds at 60 frames a second while the reader changes the breath (`advance`), and measures a settled
 * swing at every change (`beat`, `figures`). Inside: grams, centimetres, milliseconds, as in the engine. Not ported: the page's
 * start, which comes with the defaults. A change to the model is made in Python first.
 */

const LOWER_G = 0.125;
const UPPER_G = 0.025;
const LOWER_SPRING = 0.08;
const UPPER_SPRING = 0.008;
const JOINT_SPRING = 0.025;
const FRICTION = 0.02;
const CONTACT = 3;
const LENGTH_CM = 1.4;
const HEIGHT_CM = 0.25;
const WATER_PA = 98.0665;
const WATER = WATER_PA * 1e-5;
const AIR_KG_M3 = 1.138;
const START_CM = 0.01;
const ONSET_CM_MM = 6.5285;
const STEP_MS = 0.025;
const SETTLE_MS = 500;
const PARTS = 240;
const OVERTONES = 24;
export const PRESSURE_CM: readonly [number, number] = [1, 16];
export const TENSION: readonly [number, number] = [0.6, 2.5];
export const GAP_MM: readonly [number, number] = [0.1, 3];

/** How far the lower and the upper edge are out of their rest, cm, and how fast they go, cm/ms: x₁, x₁′, x₂, x₂′. */
export type State = readonly [number, number, number, number];

export const START: State = [START_CM, 0, START_CM, 0];

/** The engine's `Throat`: the breath's pressure, cm of water, the tension against the usual, the gap at rest, mm, and the edges. */
export interface Throat {
  pressure_cm: number;
  tension: number;
  gap_mm: number;
  edges: "free" | "locked";
}

/** The engine's `Beat`: one settled swing, from where the lower edge passes its rest outwards. */
export interface Beat {
  ms: number;
  lower_mm: number[];
  upper_mm: number[];
  push_cm: number[];
}

/** The engine's `VocalfoldsFigures`; `null` where the folds do not keep swinging. */
export interface VocalfoldsFigures {
  sings: boolean;
  threshold_cm: number | null;
  pitch_hz: number | null;
  widest_mm: number | null;
  shut_share: number | null;
  flow_l_s: number | null;
  work_uj: number | null;
}

/** What the engine's `Throat` refuses. */
function checkThroat({ pressure_cm, tension, gap_mm, edges }: Throat): void {
  const within = (v: number, [low, high]: readonly [number, number]) => v >= low && v <= high;
  if (!within(pressure_cm, PRESSURE_CM)) throw new Error("the breath presses with 1 to 16 cm of water");
  if (!within(tension, TENSION)) throw new Error("the tension is 0.6 to 2.5 times the usual");
  if (!within(gap_mm, GAP_MM)) throw new Error("the gap at rest is 0.1 to 3 mm");
  if (edges !== "free" && edges !== "locked") throw new Error("the edges are free or locked");
}

/** The width between two edges that are each so far out of their rest, mm; negative where they press on one another. */
export function widthMm(throat: Throat, outCm: number): number {
  return throat.gap_mm + 20 * outCm;
}

/** The pressure on the lower edges, cm of water: all of it with the upper ones shut, none with both equally wide. */
export function pushCm(pressure: number, lowerMm: number, upperMm: number): number {
  if (lowerMm <= 0) return 0;
  const narrowest = Math.max(0, Math.min(lowerMm, upperMm));
  return pressure * (1 - (narrowest / lowerMm) ** 2);
}

/** The air through the narrowest place, l/s. */
function flowLS(pressure: number, narrowestMm: number): number {
  const jet = Math.sqrt((2 * pressure * WATER_PA) / AIR_KG_M3);
  return ((Math.max(0, narrowestMm) * LENGTH_CM) / 100) * jet;
}

/** The least pressure that keeps free edges swinging, cm of water. */
function thresholdCm(tension: number, gapMm: number): number {
  return ONSET_CM_MM * tension * gapMm;
}

/** How fast the edges' places and speeds change. */
function rates(throat: Throat, [out1, v1, out2, v2]: State): State {
  const q = throat.tension;
  const lower = widthMm(throat, out1);
  const upper = widthMm(throat, out2);
  const joint = q * JOINT_SPRING * (out1 - out2);
  let force1 = pushCm(throat.pressure_cm, lower, upper) * WATER * LENGTH_CM * HEIGHT_CM;
  force1 -= FRICTION * v1 + q * LOWER_SPRING * out1 + joint;
  let force2 = joint - FRICTION * v2 - q * UPPER_SPRING * out2;
  // An overlap, in mm of width, is half that a side, in cm.
  if (lower < 0) force1 -= (q * CONTACT * LOWER_SPRING * lower) / 20;
  if (upper < 0) force2 -= (q * CONTACT * UPPER_SPRING * upper) / 20;
  if (throat.edges === "locked") {
    const both = ((force1 + force2) * q) / (LOWER_G + UPPER_G);
    return [v1, both, v2, both];
  }
  return [v1, (force1 * q) / LOWER_G, v2, (force2 * q) / UPPER_G];
}

/** One step of Runge and Kutta's. */
function step(throat: Throat, state: State, ms: number): State {
  const on = (r: State, share: number): State => [
    state[0] + share * r[0],
    state[1] + share * r[1],
    state[2] + share * r[2],
    state[3] + share * r[3],
  ];
  const k1 = rates(throat, state);
  const k2 = rates(throat, on(k1, ms / 2));
  const k3 = rates(throat, on(k2, ms / 2));
  const k4 = rates(throat, on(k3, ms));
  const mean = (n: 0 | 1 | 2 | 3) => (k1[n] + 2 * k2[n] + 2 * k3[n] + k4[n]) / 6;
  return on([mean(0), mean(1), mean(2), mean(3)], ms);
}

/** The folds so much later, in even steps no longer than the loop's. */
export function advance(throat: Throat, state: State, ms: number): State {
  const steps = Math.max(1, Math.ceil((ms * throat.tension) / STEP_MS - 1e-9));
  let now = state;
  for (let n = 0; n < steps; n += 1) now = step(throat, now, ms / steps);
  return now;
}

/** On to where the lower edge next passes its rest outwards, and how long that took, ms. */
function toCrossing(throat: Throat, from: State): [State, number] {
  const h = STEP_MS / throat.tension;
  // One step first: a start at the crossing itself lies on either side of it by rounding.
  let state = step(throat, from, h);
  let ms = h;
  for (;;) {
    const after = step(throat, state, h);
    if (state[0] < 0 && after[0] >= 0) {
      const part = (h * state[0]) / (state[0] - after[0]);
      return [step(throat, state, part), ms + part];
    }
    state = after;
    ms += h;
  }
}

/** A settled swing; `null` where the folds do not keep swinging. */
export function beat(throat: Throat): Beat | null {
  checkThroat(throat);
  if (throat.edges === "locked" || throat.pressure_cm < thresholdCm(throat.tension, throat.gap_mm)) return null;
  // A start of the gap's own size: what comes after depends on p/(Q·gap) alone.
  const out = throat.gap_mm / 20;
  const settled = advance(throat, [out, 0, out, 0], SETTLE_MS / throat.tension);
  let [state] = toCrossing(throat, settled);
  const [, ms] = toCrossing(throat, state);
  const lower = [widthMm(throat, state[0])];
  const upper = [widthMm(throat, state[2])];
  for (let n = 0; n < PARTS; n += 1) {
    state = advance(throat, state, ms / PARTS);
    lower.push(widthMm(throat, state[0]));
    upper.push(widthMm(throat, state[2]));
  }
  const push = lower.map((mm, n) => pushCm(throat.pressure_cm, mm, upper[n]));
  return { ms, lower_mm: lower, upper_mm: upper, push_cm: push };
}

/** The narrowest passage over a swing, mm, its last instant, which is its first, left out. */
function passage(swing: Beat): number[] {
  return swing.lower_mm.slice(0, -1).map((mm, n) => Math.max(0, Math.min(mm, swing.upper_mm[n])));
}

/** The sound straight above the folds: how strong the ground tone and each overtone are, the strongest 1. */
export function harmonics(throat: Throat, swing: Beat): number[] {
  const flow = passage(swing).map((mm) => flowLS(throat.pressure_cm, mm));
  const found = Array.from({ length: OVERTONES }, (_, i) => {
    const turn = (2 * Math.PI * (i + 1)) / PARTS;
    let [re, im] = [0, 0];
    flow.forEach((u, n) => {
      re += u * Math.cos(turn * n);
      im += u * Math.sin(turn * n);
    });
    return (i + 1) * Math.hypot(re, im);
  });
  const loudest = Math.max(...found);
  return found.map((a) => a / loudest);
}

/** What the air gives one fold in a swing: the area the push draws over the lower edge's way, µJ. */
function workUj(swing: Beat): number {
  let total = 0;
  for (let n = 0; n < PARTS; n += 1) {
    const way = (swing.lower_mm[n + 1] - swing.lower_mm[n]) / 2000;
    total += ((swing.push_cm[n] + swing.push_cm[n + 1]) / 2) * WATER_PA * way;
  }
  return total * LENGTH_CM * HEIGHT_CM * 1e-4 * 1e6;
}

/** The page's numbers; `swing` is this throat's `beat`, which the page draws too. */
export function figures(throat: Throat, swing: Beat | null): VocalfoldsFigures {
  const least = throat.edges === "locked" ? null : thresholdCm(throat.tension, throat.gap_mm);
  const silent = { pitch_hz: null, widest_mm: null, shut_share: null, flow_l_s: null, work_uj: null };
  if (!swing) return { sings: false, threshold_cm: least, ...silent };
  const narrowest = passage(swing);
  return {
    sings: true,
    threshold_cm: least,
    pitch_hz: 1000 / swing.ms,
    widest_mm: Math.max(...narrowest),
    shut_share: narrowest.filter((mm) => mm === 0).length / PARTS,
    flow_l_s: narrowest.reduce((sum, mm) => sum + flowLS(throat.pressure_cm, mm), 0) / PARTS,
    work_uj: workUj(swing),
  };
}
