/**
 * What cracks in a finger, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/knuckle_crack.py` (the pressure between the joint's two surfaces, the pull that
 * tears the fluid, the bubble that dissolves and blocks the next crack), held to it by `simulate.test.ts`.
 *
 * Why here: the reader pulls and waits with sliders, and the joint follows at once. A change to the model is made in Python
 * first.
 */

export const AIR_PA = 101_325;
export const HEAD_MM = 6.44;
export const CUP_MM = 11.46;
export const EDGE_RAD = Math.PI / 4;
export const SHARE = 0.15;
export const TEAR_PA = -460_000;
export const JUMP_MM = 0.96;
export const DIFFUSION_MM2_S = 1.92e-3;
export const SOLUBILITY = 0.83;
export const HALVINGS = 80;

export const PULL_N: [number, number] = [0, 120];
export const GAP_MM: [number, number] = [0.3, 2];
export const BUBBLE_MM: [number, number] = [0.5, 3];
export const DISSOLVED: [number, number] = [0, 0.6];
export const MINUTES: [number, number] = [0, 60];

/** The engine's `Joint`: the pull, the gap at rest, the last crack's gas as a ball's radius, the share of gas the fluid
 *  already holds, and the minutes since that crack. */
export interface Joint {
  pull_n: number;
  gap_mm: number;
  bubble_mm: number;
  dissolved: number;
  minutes: number;
}

export type JointState = "rest" | "sticks" | "tension" | "cracks" | "gas" | "opens";

/** The engine's `KnuckleFigures`. */
export interface KnuckleFigures {
  state: JointState;
  centre_pa: number | null;
  needed_n: number;
  tension_n: number;
  life_min: number;
  gas_mm: number;
  gap_mm: number;
}

/** The engine's `Joint.__post_init__`: the same bounds, the same refusals. */
function checkJoint(j: Joint): void {
  const bounds: [number, [number, number], string][] = [
    [j.pull_n, PULL_N, "the pull is 0 to 120 N"],
    [j.gap_mm, GAP_MM, "the gap at rest is 0.3 to 2 mm"],
    [j.bubble_mm, BUBBLE_MM, "the bubble's radius is 0.5 to 3 mm"],
    [j.dissolved, DISSOLVED, "the fluid already holds 0 to 60 % of the gas"],
    [j.minutes, MINUTES, "the last crack was 0 to 60 minutes ago"],
  ];
  for (const [value, [low, high], what] of bounds) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(what);
  }
}

export function dropPa(pull: number, gap: number, theta: number): number {
  const ecc = 1 - gap / (CUP_MM - HEAD_MM);
  const edge = Math.cos(EDGE_RAD);
  const near = 1 - ecc;
  const far = 1 - ecc * edge;
  const whole =
    1 / (ecc * near) +
    Math.log(near) / ecc ** 2 -
    edge / (ecc * far) -
    Math.log(far) / ecc ** 2 -
    Math.sin(EDGE_RAD) ** 2 / (2 * far ** 2);
  const head = 2 * Math.PI * (HEAD_MM / 1000) ** 2;
  return ((SHARE * pull) / (head * whole)) * (1 / (1 - ecc * Math.cos(theta)) ** 2 - 1 / far ** 2);
}

function neededN(gap: number, pressure: number): number {
  return (AIR_PA - pressure) / dropPa(1, gap, 0);
}

/** `Λ`, `p` and `q`. */
function law(dissolved: number): { strength: number; p: number; q: number } {
  const strength = SOLUBILITY * (1 - dissolved);
  const p = strength / Math.sqrt(Math.PI);
  return { strength, p, q: Math.sqrt(2 * strength - p * p) };
}

function lifeMin(bubble: number, dissolved: number): number {
  const { strength, p, q } = law(dissolved);
  const share = Math.exp(((-2 * p) / q) * Math.atan(q / p)) / (2 * strength);
  return (bubble ** 2 * share) / DIFFUSION_MM2_S / 60;
}

function leftMm(bubble: number, dissolved: number, minutes: number): number {
  if (minutes <= 0) return bubble;
  if (minutes >= lifeMin(bubble, dissolved)) return 0;
  const { strength, p, q } = law(dissolved);
  const s = Math.sqrt(DIFFUSION_MM2_S * minutes * 60) / bubble;
  const when = (v: number) =>
    Math.exp((p / q) * (Math.atan((v + p) / q) - Math.PI / 2)) / Math.sqrt(v * v + 2 * p * v + 2 * strength);
  let low = 0;
  let high = 1 / s;
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = (low + high) / 2;
    if (when(middle) > s) low = middle;
    else high = middle;
  }
  return bubble * s * high;
}

export function figures(j: Joint): KnuckleFigures {
  checkJoint(j);
  const needed = neededN(j.gap_mm, TEAR_PA);
  const rest = {
    needed_n: needed,
    tension_n: neededN(j.gap_mm, 0),
    life_min: lifeMin(j.bubble_mm, j.dissolved),
  };
  const gas = leftMm(j.bubble_mm, j.dissolved, j.minutes);
  if (gas > 0) {
    const gap = j.gap_mm + JUMP_MM * Math.min(1, j.pull_n / needed);
    return { ...rest, state: j.pull_n > 0 ? "opens" : "gas", centre_pa: null, gas_mm: gas, gap_mm: gap };
  }
  if (j.pull_n >= needed) {
    return { ...rest, state: "cracks", centre_pa: null, gas_mm: j.bubble_mm, gap_mm: j.gap_mm + JUMP_MM };
  }
  const centre = AIR_PA - dropPa(j.pull_n, j.gap_mm, 0);
  const pulled = centre >= 0 ? "sticks" : "tension";
  return { ...rest, state: j.pull_n === 0 ? "rest" : pulled, centre_pa: centre, gas_mm: 0, gap_mm: j.gap_mm };
}
