/**
 * The leaf that washes itself, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/lotus_leaf.py` (the angle
 * a drop shows on a rough or a smooth waxy skin, its shape under its own weight, what holds it back, the tilt at which it runs and
 * whether it lifts the grains of dirt in its way), held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the drawings follow at once. Not ported: the page's start, which comes with the
 * defaults. A change to the model is made in Python first.
 */

/** Rough with air under the drop, rough with the water pressed in, or smooth wax. */
export type Surface = "air" | "wet" | "smooth";

/** The engine's `Setup`: the skin, the drop, the leaf's tilt, the wax, the share of tops, the roughness, and whether dirt lies on it. */
export interface Setup {
  surface: Surface;
  volume_ul: number;
  tilt_deg: number;
  wax_deg: number;
  share_pct: number;
  roughness: number;
  dirty: boolean;
}

/** The engine's `LotusFigures`. */
export interface LotusFigures {
  state: Surface;
  apparent_deg: number;
  base_mm: number;
  height_mm: number;
  spread: number;
  hold_un: number;
  dirt_un: number;
  weight_un: number;
  roll_deg: number | null;
  rolls: boolean;
  grip: number;
  lifts: boolean;
  grains_per_cm: number;
  air_from: number | null;
}

export const SURFACES: readonly Surface[] = ["air", "wet", "smooth"];

const TENSION_N_M = 0.0728;
const DENSITY_KG_M3 = 998.0;
const G_M_S2 = 9.81;
const CAPILLARY_MM = 1000 * Math.sqrt(TENSION_N_M / (DENSITY_KG_M3 * G_M_S2));
const SHAPE = 24 / Math.PI ** 3;
const PINNING = 3.8;
const HALF_SPREAD_DEG = 6.0;

const GRAIN_M = 25e-6;
const ADHESION_N_M = 0.11;
const REAL_CONTACT = 0.2;
const GRAIN_COVER = 0.1;

/** The sliders' ends, which the engine keeps to as well. */
export const VOLUME_UL: readonly [number, number] = [1.0, 50.0];
export const TILT_DEG: readonly [number, number] = [0.0, 90.0];
export const WAX_DEG: readonly [number, number] = [75.0, 115.0];
export const SHARE_PCT: readonly [number, number] = [0.5, 40.0];
export const ROUGHNESS: readonly [number, number] = [1.0, 2.0];

const STEPS = 120;
const HALVINGS = 60;
const TOP_MM: readonly [number, number] = [1e-3, 1e2];

const within = (value: number, [low, high]: readonly [number, number]) =>
  Number.isFinite(value) && low <= value && value <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!SURFACES.includes(setup.surface)) throw new Error("the skin is rough with air, rough and wet, or smooth");
  if (!within(setup.volume_ul, VOLUME_UL)) throw new Error("the drop is 1 to 50 microlitres");
  if (!within(setup.tilt_deg, TILT_DEG)) throw new Error("the leaf is tilted by 0 to 90 degrees");
  if (!within(setup.wax_deg, WAX_DEG)) throw new Error("water stands on the wax at 75 to 115 degrees");
  if (!within(setup.share_pct, SHARE_PCT)) throw new Error("0.5 to 40 percent of the ground is tops");
  if (!within(setup.roughness, ROUGHNESS)) throw new Error("the surface is 1 to 2 times the ground");
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

interface Drop {
  volume_ul: number;
  /** From the top to the edge: how far from the middle, how far under the top, mm. */
  line: [number, number][];
}

/** The drop whose top is curved with the radius `topMm`, down to where its side has turned by `angle`. */
function dropOf(topMm: number, angle: number): Drop {
  const rates = (turned: number, x: number, z: number): [number, number, number] => {
    const bend = x === 0 ? 1 / topMm : 2 / topMm + z / CAPILLARY_MM ** 2 - Math.sin(turned) / x;
    const down = Math.sin(turned) / bend;
    return [Math.cos(turned) / bend, down, Math.PI * x * x * down];
  };
  let x = 0;
  let z = 0;
  let volume = 0;
  const step = angle / STEPS;
  const line: [number, number][] = [[x, z]];
  for (let k = 0; k < STEPS; k += 1) {
    const at = k * step;
    const a = rates(at, x, z);
    const b = rates(at + step / 2, x + (step / 2) * a[0], z + (step / 2) * a[1]);
    const c = rates(at + step / 2, x + (step / 2) * b[0], z + (step / 2) * b[1]);
    const d = rates(at + step, x + step * c[0], z + step * c[1]);
    x += (step / 6) * (a[0] + 2 * b[0] + 2 * c[0] + d[0]);
    z += (step / 6) * (a[1] + 2 * b[1] + 2 * c[1] + d[1]);
    volume += (step / 6) * (a[2] + 2 * b[2] + 2 * c[2] + d[2]);
    line.push([x, z]);
  }
  return { volume_ul: volume, line };
}

const stateOf = (setup: Setup): Surface => (setup.surface === "air" && setup.wax_deg <= 90 ? "wet" : setup.surface);

/** The cosine of the angle the drop shows, and the difference of the cosines at its two edges. */
function cosines(setup: Setup): [number, number] {
  const state = stateOf(setup);
  const wax = radians(setup.wax_deg);
  const half = radians(HALF_SPREAD_DEG);
  if (state === "air") {
    const share = setup.share_pct / 100;
    return [share * (Math.cos(wax) + 1) - 1, (PINNING / 4) * share * Math.log(Math.PI / share)];
  }
  const factor = state === "wet" ? setup.roughness : 1;
  const advancing = Math.max(-1, factor * Math.cos(wax + half));
  return [factor * Math.cos(wax), factor * Math.cos(wax - half) - advancing];
}

/** The drop of the wanted volume at the angle it shows. */
function sitting(setup: Setup): Drop {
  const angle = Math.acos(cosines(setup)[0]);
  let [low, high] = TOP_MM;
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = Math.sqrt(low * high);
    if (dropOf(middle, angle).volume_ul < setup.volume_ul) low = middle;
    else high = middle;
  }
  return dropOf(Math.sqrt(low * high), angle);
}

/** What lifting the grains in its way holds a drop back with. */
function dirtUn(baseMm: number): number {
  const spring = (2 * Math.PI * TENSION_N_M) / (0.81 - Math.log((1000 * GRAIN_M) / CAPILLARY_MM));
  const gripN = 1.5 * Math.PI * GRAIN_M * REAL_CONTACT * ADHESION_N_M;
  return (((1000 * baseMm * GRAIN_COVER) / GRAIN_M ** 2) * gripN ** 2) / (2 * spring);
}

export function figures(setup: Setup): LotusFigures {
  checkSetup(setup);
  const state = stateOf(setup);
  const [cosine, spread] = cosines(setup);
  const { line } = sitting(setup);
  const [base, height] = line[line.length - 1];
  const width = 2 * base;
  const contact = state === "smooth" ? 1 : REAL_CONTACT;
  const grip = (1.5 * contact * ADHESION_N_M) / (2 * TENSION_N_M);
  const lifts = state === "air" && grip < 1;
  const hold = 1000 * SHAPE * TENSION_N_M * width * spread;
  const dirt = lifts && setup.dirty ? dirtUn(width) : 0;
  const weight = (DENSITY_KG_M3 * G_M_S2 * setup.volume_ul) / 1000;
  const needed = (hold + dirt) / weight;
  const roll = needed <= 1 ? degrees(Math.asin(needed)) : null;
  const share = setup.share_pct / 100;
  const wax = Math.cos(radians(setup.wax_deg));
  return {
    state,
    apparent_deg: degrees(Math.acos(cosine)),
    base_mm: width,
    height_mm: height,
    spread,
    hold_un: hold,
    dirt_un: dirt,
    weight_un: weight,
    roll_deg: roll,
    rolls: roll !== null && setup.tilt_deg >= roll,
    grip,
    lifts,
    grains_per_cm: ((GRAIN_COVER / GRAIN_M ** 2) * width) / 1000 / 100,
    air_from: setup.wax_deg > 90 ? share + (1 - share) / -wax : null,
  };
}

/** The drop's side as it is drawn: from the top to the edge, how far from the middle and how high over the ground, mm. */
export function outline(setup: Setup): [number, number][] {
  checkSetup(setup);
  const { line } = sitting(setup);
  const height = line[line.length - 1][1];
  return line.map(([x, z]) => [x, height - z]);
}
