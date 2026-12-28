/**
 * Fins cool the processor, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/cooling_fins.py`: a comb of aluminium
 * plates on a chip, the fan that blows through it and how warm the plate under the comb gets; held to it by `simulate.test.ts`.
 *
 * Why here: the comb and the chart follow the sliders at once. A change to the model is made in Python first.
 */

const SIDE_M = 0.05;
const BASE_M = 0.002;
const METAL_W_MK = 200;
const AIR_C = 25;
const AIR_W_MK = 0.02551;
const AIR_M2_S = 1.562e-5;
const AIR_KG_M3 = 1.184;
const AIR_PRANDTL = 0.7296;

const FAN = [4.5, -2.13, -2.53, 2.9, -1.06, 0.133];
const MM_WATER_PA = 9.80665;
const FAN_END_L_S = 2.9;
const STEADY_M_S = 2;
export const WINDS = ["fan", "steady"] as const;
const FRICTION = [24, -32.527, 46.721, -40.829, 22.954, -6.089];
const HALVINGS = 60;

type Ends = readonly [number, number];
export const FINS: Ends = [4, 40];
export const HEIGHT_MM: Ends = [10, 50];
export const THICK_MM: Ends = [0.2, 1];
export const POWER_W: Ends = [10, 150];

/** The engine's `Setup`. */
export interface Setup {
  fins: number;
  height_mm: number;
  thick_mm: number;
  power_w: number;
  wind: string;
}

/** The engine's `CoolingfinsFigures`. */
export interface CoolingfinsFigures {
  warmer_k: number;
  plate_c: number;
  tip_c: number;
  gap_mm: number;
  plates: number;
  flow_l_s: number;
  speed_m_s: number;
  drop_pa: number;
  slender: number;
  efficiency: number;
  bare_w: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Number.isInteger(s.fins) || s.fins < FINS[0] || s.fins > FINS[1]) {
    throw new Error(`the fins must be a whole number from ${FINS[0]} to ${FINS[1]}`);
  }
  const bounds: [string, number, Ends][] = [
    ["the fins' height, mm,", s.height_mm, HEIGHT_MM],
    ["the fins' thickness, mm,", s.thick_mm, THICK_MM],
    ["the chip's heat, W,", s.power_w, POWER_W],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
  if (!WINDS.some((wind) => wind === s.wind)) throw new Error("the wind is the fan's or steady");
}

function polynomial(factors: readonly number[], x: number): number {
  return factors.reduceRight((total, factor) => total * x + factor, 0);
}

/** What the fan still pushes with while it moves `flowLS`. */
export function fanPa(flowLS: number): number {
  return MM_WATER_PA * polynomial(FAN, flowLS);
}

function layer(reynolds: number): number {
  return 0.664 * Math.sqrt(reynolds) * AIR_PRANDTL ** (1 / 3);
}

/** Teertstra's formula for the air between two plates. */
function nusselt(reynolds: number): number {
  const narrow = (reynolds * AIR_PRANDTL) / 2;
  const entering = layer(reynolds) * Math.sqrt(1 + 3.65 / Math.sqrt(reynolds));
  return (narrow ** -3 + entering ** -3) ** (-1 / 3);
}

function gapM(s: Setup): number {
  return (SIDE_M - (s.fins * s.thick_mm) / 1000) / (s.fins - 1);
}

function betweenMS(s: Setup, flowLS: number): number {
  return (flowLS / 1000 / ((SIDE_M * s.height_mm) / 1000)) * (1 + s.thick_mm / 1000 / gapM(s));
}

function dropPa(s: Setup, flowLS: number): number {
  const gap = gapM(s);
  const height = s.height_mm / 1000;
  const speed = betweenMS(s, flowLS);
  const reynolds = (speed * 2 * gap) / AIR_M2_S;
  const length = SIDE_M / (2 * gap * reynolds);
  const friction = Math.hypot(3.44 / Math.sqrt(length), polynomial(FRICTION, gap / height)) / reynolds;
  const openShare = 1 - (s.fins * s.thick_mm) / 1000 / SIDE_M;
  const ends = 0.42 * (1 - openShare ** 2) + (1 - openShare ** 2) ** 2;
  const walls = (s.fins * (2 * height * SIDE_M + gap * SIDE_M)) / (height * SIDE_M);
  return ((AIR_KG_M3 * speed ** 2) / 2) * (friction * walls + ends);
}

function flowLS(s: Setup): number {
  if (s.wind === "steady") return (1000 * STEADY_M_S * SIDE_M * s.height_mm) / 1000;
  let low = 0;
  let high = FAN_END_L_S;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    if (fanPa(middle) > dropPa(s, middle)) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** How warm the fin still is `share` of the way up, as a share of its root's warmth above the air. */
export function along(slender: number, share: number): number {
  return Math.cosh(slender * (1 - share)) / Math.cosh(slender);
}

/** The page's numbers, everything steady. */
export function figures(s: Setup): CoolingfinsFigures {
  checkSetup(s);
  const gap = gapM(s);
  const height = s.height_mm / 1000;
  const thick = s.thick_mm / 1000;
  const flow = flowLS(s);
  const speed = betweenMS(s, flow);
  const passes = (nusselt((speed * gap ** 2) / (AIR_M2_S * SIDE_M)) * AIR_W_MK) / gap;
  const slender = height * Math.sqrt((passes * 2 * (thick + SIDE_M)) / (METAL_W_MK * thick * SIDE_M));
  const efficiency = Math.tanh(slender) / slender;
  const finsM2 = s.fins * 2 * (thick + SIDE_M) * height;
  const rootK = s.power_w / (passes * (efficiency * finsM2 + (s.fins - 1) * gap * SIDE_M));
  const warmer = rootK + (s.power_w * BASE_M) / (METAL_W_MK * SIDE_M ** 2);
  const most = s.wind === "fan" ? FAN_END_L_S : flow;
  const bare = (layer(((most / 1000 / (SIDE_M * height)) * SIDE_M) / AIR_M2_S) * AIR_W_MK) / SIDE_M;
  return {
    warmer_k: warmer,
    plate_c: AIR_C + warmer,
    tip_c: AIR_C + rootK * along(slender, 1),
    gap_mm: 1000 * gap,
    plates: (2 * s.fins * height) / SIDE_M,
    flow_l_s: flow,
    speed_m_s: speed,
    drop_pa: dropPa(s, flow),
    slender,
    efficiency,
    bare_w: rootK * bare * SIDE_M ** 2,
  };
}

/** How much warmer than the air the plate gets with 4, 5 … 40 fins, all else as in `s`. */
export function curve(s: Setup): number[] {
  return Array.from({ length: FINS[1] - FINS[0] + 1 }, (_, k) => figures({ ...s, fins: FINS[0] + k }).warmer_k);
}

/** The number of fins that keeps the plate coolest, from a `curve`. */
export function bestFins(warmerK: readonly number[]): number {
  return FINS[0] + warmerK.indexOf(Math.min(...warmerK));
}
