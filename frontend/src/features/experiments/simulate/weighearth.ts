/**
 * Weighing the Earth (`experiments.weighearth`), in the browser: the port of the engine's `cavendish_balance.py`, held to
 * it by `simulate/cases/weighearth.json`. What is modelled, from which sources, and what is left out stands there. A change
 * to the model is made in both and the cases rewritten.
 */

const G_M3_KG_S2 = 6.6743e-11;
const G0 = 9.80665;
const EARTH_M = 6_371_000;
const BALL_KG = 11_262 * 6.479891e-5;
export const ARM_M = 73.3 * 0.0254;
export const CASE_MM = 19.05;
const SWING_LEFT = 0.925;

export const LEADS_KG = [10, 160] as const;
export const GAPS_CM = [20, 50] as const;
export const SWINGS_MIN = [5, 30] as const;
export const PUSHES_NN = [-100, 100] as const;

export const RUN_SWINGS = 4;
export const KEPT = 48;
const STEPS = 192;

const READINGS: readonly (readonly [number, number])[] = [
  [895, 13.17],
  [882, 14.14],
  [879, 13.56],
  [894, 13.28],
  [414, 2.95],
  [417, 2.9],
  [417, 3.03],
  [417, 3.0],
];
const DIVISION_MM = ((25.4 / 20) * 36.65) / 38.3;

/** The engine's `Balance`: a lead ball's mass, its distance, a whole swing, the draught's push. */
export interface Balance {
  lead_kg: number;
  gap_cm: number;
  swing_min: number;
  push_nn: number;
}

/** Where the lead stands: beside the balls on one side or the other, or crosswise. */
export type Side = -1 | 0 | 1;

/** Refuses what the engine refuses. */
function checkBalance(balance: Balance): void {
  const inside = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;
  if (!inside(balance.lead_kg, LEADS_KG)) throw new Error("the balance has a lead ball of 10 to 160 kg");
  if (!inside(balance.gap_cm, GAPS_CM)) throw new Error("the balance has a distance of 20 to 50 cm");
  if (!inside(balance.swing_min, SWINGS_MIN)) throw new Error("the balance has a swing of 5 to 30 minutes");
  if (!inside(balance.push_nn, PUSHES_NN)) throw new Error("the balance has a push of at most 100 nN");
}

const omega2 = (balance: Balance) => ((2 * Math.PI) / (60 * balance.swing_min)) ** 2;

/** The pull on a ball `towardM` nearer to its lead, for G·M = 1: the near lead less the far one. */
function reach(balance: Balance, towardM: number): number {
  const near = balance.gap_cm / 100 - towardM;
  const far = balance.gap_cm / 100 + towardM;
  return 1 / near ** 2 - far / (far * far + ARM_M * ARM_M) ** 1.5;
}

function push(balance: Balance, side: Side, s: number): number {
  const steady = (balance.push_nn * 1e-9) / BALL_KG;
  return side === 0 ? steady : steady + side * G_M3_KG_S2 * balance.lead_kg * reach(balance, side * s);
}

/** Where the arm comes to rest, in mm at a ball; null where only the case holds it. */
export function restMm(balance: Balance, side: Side): number | null {
  checkBalance(balance);
  const w2 = omega2(balance);
  if (side === 0) return (1000 * push(balance, 0, 0)) / w2;
  const wall = CASE_MM / 1000;
  const left = (u: number) => side * push(balance, side, side * u) - w2 * u;
  if (left(-wall) <= 0) return null;
  let low = -wall;
  let high = -wall;
  let found = false;
  for (let k = 1; k <= 200 && !found; k++) {
    high = wall * (k / 100 - 1);
    if (left(high) <= 0) found = true;
    else low = high;
  }
  if (!found) return null;
  for (let k = 0; k < 60; k++) {
    const middle = (low + high) / 2;
    if (left(middle) > 0) low = middle;
    else high = middle;
  }
  return side * (low + high) * 500;
}

/** The arm's way after the lead was moved: places, speeds, turning points and the reading from three of them. */
export interface Run {
  s_mm: number[];
  v_mm_s: number[];
  turns: [number, number][];
  reading_mm: number | null;
}

export function run(balance: Balance, side: Side, sMm: number, vMmS: number): Run {
  checkBalance(balance);
  if (!(Math.abs(sMm) <= CASE_MM && Math.abs(vMmS) <= 1)) {
    throw new Error("the arm starts inside the case, slower than 1 mm/s");
  }
  const period = 60 * balance.swing_min;
  const w2 = omega2(balance);
  const h = period / STEPS;
  const drag = (-4 * Math.log(SWING_LEFT)) / period;
  const wall = CASE_MM / 1000;
  const speeding = (s: number, v: number) => push(balance, side, s) - w2 * s - drag * v;
  let s = sMm / 1000;
  let v = vMmS / 1000;
  const places = [sMm];
  const speeds = [vMmS];
  let turns: [number, number][] = [];
  for (let k = 0; k < RUN_SWINGS * STEPS; k++) {
    const a1 = speeding(s, v);
    const a2 = speeding(s + (h / 2) * v, v + (h / 2) * a1);
    const a3 = speeding(s + (h / 2) * v + ((h * h) / 4) * a1, v + (h / 2) * a2);
    const a4 = speeding(s + h * v + ((h * h) / 2) * a2, v + h * a3);
    let s1 = s + h * v + ((h * h) / 6) * (a1 + a2 + a3);
    let v1 = v + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
    if (Math.abs(s1) >= wall) {
      s1 = Math.sign(s1) * wall;
      v1 = 0;
      turns = [];
    } else if (v * v1 < 0) {
      const part = v / (v - v1);
      turns.push([(k + part) * h, 1000 * (s + (part * h * v) / 2)]);
    }
    s = s1;
    v = v1;
    if ((k + 1) % (STEPS / KEPT) === 0) {
      places.push(1000 * s);
      speeds.push(1000 * v);
    }
  }
  const reading = turns.length >= 3 ? ((turns[0][1] + turns[2][1]) / 2 + turns[1][1]) / 2 : null;
  return { s_mm: places, v_mm_s: speeds, turns, reading_mm: reading };
}

/** What a reading says: Newton's constant, the Earth's density and its mass. */
interface Weighing {
  g_m3_kg_s2: number;
  density_g_cm3: number;
  earth_kg: number;
}

const earthOf = (constant: number): Weighing => ({
  g_m3_kg_s2: constant,
  density_g_cm3: (3 * G0) / (4 * Math.PI * EARTH_M * constant) / 1000,
  earth_kg: (G0 * EARTH_M ** 2) / constant,
});

/** The Earth from the places of rest on side −1 and on side 1, or from one alone; null if they go the wrong way. */
export function weigh(balance: Balance, belowMm: number | null, aboveMm: number | null): Weighing | null {
  checkBalance(balance);
  let way = 0;
  let pull = 0;
  const seen: [Side, number | null][] = [
    [-1, belowMm],
    [1, aboveMm],
  ];
  for (const [side, place] of seen) {
    if (place === null) continue;
    if (!(Math.abs(place) <= CASE_MM)) throw new Error("a reading lies inside the case");
    way += (side * place) / 1000;
    pull += reach(balance, (side * place) / 1000);
  }
  return way > 0 ? earthOf((omega2(balance) * way) / (balance.lead_kg * pull)) : null;
}

/** The page's numbers for one balance. */
interface BalanceFigures {
  pull_nn: number;
  weight_millions: number;
  wire_unm_rad: number;
  aside_mm: number;
  far_share: number;
  earth: Weighing;
}

/** The way aside for a pull that does not grow, in mm: it goes with the square of the swing's time. */
export function asideMm(balance: Balance): number {
  return (1000 * G_M3_KG_S2 * balance.lead_kg * reach(balance, 0)) / omega2(balance);
}

/** Cavendish's corrected readings: a whole swing (min) and the way aside (mm). */
export function hisPoints(): [number, number][] {
  return READINGS.map(([half, divisions]) => [(2 * half) / 60, divisions * DIVISION_MM]);
}

export function figures(balance: Balance): BalanceFigures {
  checkBalance(balance);
  const near = reach(balance, 0);
  const pull = G_M3_KG_S2 * balance.lead_kg * BALL_KG * near;
  return {
    pull_nn: pull * 1e9,
    weight_millions: (BALL_KG * G0) / pull / 1e6,
    wire_unm_rad: ((omega2(balance) * BALL_KG * ARM_M ** 2) / 2) * 1e6,
    aside_mm: asideMm(balance),
    far_share: 1 - near * (balance.gap_cm / 100) ** 2,
    earth: earthOf(G_M3_KG_S2),
  };
}
