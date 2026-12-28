/**
 * The drop that jumps back: the browser's port of the engine's `worthington_jet.py`, held to it by `simulate.test.ts`
 * (`simulate/cases/dropjet.json`). What the model is, where its measured points come from and what it leaves out stands there.
 */

/** Gravity, m/s². */
const G = 9.81;
/** Across the falling drop, mm. */
export const DROP_MM = 2.7;
/** The end speed of a water drop of that size, m/s. */
const END_WATER_MS = 8.9;
/** Density, kg/m³, and surface tension, N/m. */
const LIQUIDS = { water: [1000, 0.072], ethanol: [780, 0.022] } as const;
export type Liquid = keyof typeof LIQUIDS;
/** The fall's ends, cm. */
export const HEIGHT_CM = [1, 100] as const;
/** The fall that gives the needles, cm. */
export const NEEDLE_CM = { water: 22, ethanol: 5.5 } as const;
/** Froude numbers where slow jets, needles and crater jets begin. */
const REGIMES = { water: [60, 90, 210], ethanol: [18, 25, 80] } as const;
/** The jet's speed at the level in shares of the drop's: Froude number, least, middle, greatest. */
const JETS: Record<Liquid, readonly (readonly number[])[]> = {
  water: [
    [59, 0.1, 0.13, 0.19],
    [72, 0.21, 0.47, 1.32],
    [84, 0.28, 0.49, 1.79],
    [98, 0.37, 0.51, 1.57],
    [112, 0.33, 0.5, 1.93],
    [128, 0.8, 2.34, 3.55],
    [147, 0.87, 2.43, 3.07],
    [162, 1.28, 2.5, 3.23],
    [175, 1.42, 1.64, 2.53],
    [183, 0.71, 0.97, 3.04],
    [200, 0.67, 1.05, 1.88],
    [224, 0.6, 0.74, 1.77],
    [244, 0.49, 0.65, 0.84],
    [264, 0.46, 0.53, 0.6],
    [285, 0.48, 0.55, 0.64],
    [327, 0.44, 0.48, 0.53],
    [377, 0.41, 0.44, 0.53],
    [424, 0.39, 0.42, 0.46],
    [472, 0.29, 0.34, 0.42],
    [524, 0.29, 0.34, 0.4],
    [580, 0.22, 0.29, 0.33],
    [620, 0.15, 0.24, 0.29],
    [680, 0.23, 0.26, 0.35],
  ],
  ethanol: [
    [16, 0, 0.21, 0.3],
    [26, 0.4, 1.05, 1.7],
    [42, 0.69, 2.31, 3.92],
    [55, 0.53, 0.86, 1.19],
    [64, 0.54, 0.81, 2.31],
    [90, 0.64, 0.77, 0.8],
    [120, 0.62, 0.65, 0.73],
    [152, 0.52, 0.6, 0.72],
    [182, 0.5, 0.55, 0.65],
    [238, 0.31, 0.38, 0.64],
    [290, 0.32, 0.41, 0.43],
    [354, 0.2, 0.26, 0.28],
    [437, 0.19, 0.22, 0.24],
    [524, 0.14, 0.21, 0.22],
    [572, 0.13, 0.2, 0.22],
  ],
};
/** The first drop's radius in shares of the fallen one's, water only: Froude number, middle. */
const DROPS: readonly (readonly number[])[] = [
  [98, 0.27],
  [113, 0.33],
  [129, 0.06],
  [145, 0.04],
  [161, 0.04],
  [175, 0.05],
  [183, 0.18],
  [200, 0.13],
  [224, 0.31],
  [244, 0.4],
  [264, 0.55],
  [287, 0.56],
  [325, 0.61],
  [378, 0.6],
  [420, 0.63],
  [472, 1.07],
  [524, 0.89],
  [581, 1.31],
  [620, 1.53],
  [680, 1.55],
];
const PHI_POWER = -0.156;
const XI = 0.34;
/** The least Froude number, by the drop's radius, that the fit was made for. */
const FITTED_FROM = 100;
/** The jet starts this many opening times after the impact. */
const JET_FROM = 1.5;
/** The rule's factor. */
const RULE = 8;
/** The picture reaches this far above the level, mm. */
export const VIEW_MM = 22;
const CLOCK_STEPS = 400;

/** The engine's `Setup`: the fall, cm, and the liquid of drop and pool. */
export interface Setup {
  height_cm: number;
  liquid: Liquid;
}

export type Regime = "none" | "slow" | "needle" | "cavity";

/** The engine's `DropjetFigures`. */
export interface DropjetFigures {
  impact_ms: number;
  froude: number;
  regime: Regime;
  crater_mm: number;
  crater_pct: number | null;
  opening_ms: number;
  jet_ms: number;
  jet_low_ms: number;
  jet_high_ms: number;
  times: number;
  rule_ms: number;
  drop_mm: number | null;
  drop_pct: number | null;
  rise_cm: number | null;
  jet_from_ms: number;
  end_ms: number;
}

/** The engine's `Moment`: the falling drop's middle above the level, the crater's radius and the jet's tip, mm. */
export interface Moment {
  falling_mm: number | null;
  crater_mm: number;
  tip_mm: number | null;
}

/** The engine's refusals. */
function checkSetup({ height_cm, liquid }: Setup): void {
  if (!Object.hasOwn(LIQUIDS, liquid)) throw new Error("liquid must be water or ethanol");
  if (!(height_cm >= HEIGHT_CM[0] && height_cm <= HEIGHT_CM[1])) throw new Error("height_cm must be 1 to 100");
}

/** The drop's speed at the level, m/s. */
function impactMs({ height_cm, liquid }: Setup): number {
  const end = END_WATER_MS * Math.sqrt(LIQUIDS[liquid][0] / LIQUIDS.water[0]);
  return end * Math.sqrt(-Math.expm1((-2 * G * height_cm) / 100 / end ** 2));
}

/** How many of the rising `marks` are at or below `at`. */
function reached(marks: readonly number[], at: number): number {
  let [low, high] = [0, marks.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (marks[middle] <= at) low = middle + 1;
    else high = middle;
  }
  return low;
}

/** The knots' values at `at`, straight between them, held beyond the ends. */
function between(knots: readonly (readonly number[])[], at: number): number[] {
  const k = reached(
    knots.map((knot) => knot[0]),
    at,
  );
  if (k === 0) return knots[0].slice(1);
  if (k === knots.length) return knots[k - 1].slice(1);
  const [low, high] = [knots[k - 1], knots[k]];
  const share = (at - low[0]) / (high[0] - low[0]);
  return low.slice(1).map((a, i) => a + share * (high[i + 1] - a));
}

/** The jet's least, middle and greatest speed in shares of the drop's; naught where no jet forms. */
function jetShares(liquid: Liquid, froude: number): number[] {
  return froude >= REGIMES[liquid][0] ? between(JETS[liquid], froude) : [0, 0, 0];
}

/** The time to each step of the angle, by the midpoints; its last is the whole. */
const CLOCK: readonly number[] = (() => {
  const step = Math.PI / 2 / CLOCK_STEPS;
  const times = [0];
  for (let k = 0; k < CLOCK_STEPS; k++) times.push(times[k] + step * Math.sin((k + 0.5) * step) ** 0.25);
  return times;
})();

/** The crater's radius in shares of its largest, `opened` opening times after the impact. */
function craterShare(opened: number): number {
  if (!(opened > 0 && opened < 2)) return 0;
  const due = (opened <= 1 ? opened : 2 - opened) * CLOCK[CLOCK_STEPS];
  const k = Math.min(reached(CLOCK, due) - 1, CLOCK_STEPS - 1);
  const angle = ((k + (due - CLOCK[k]) / (CLOCK[k + 1] - CLOCK[k])) * Math.PI) / 2 / CLOCK_STEPS;
  return Math.sqrt(Math.sin(angle));
}

/** When the picture ends, s after the impact: the crater is shut, and the tip at its top or at the picture's. */
function endS(opening: number, crater: number, jet: number): number {
  if (jet <= 0) return 2 * opening;
  const top = VIEW_MM / 1000;
  const above = jet ** 2 / (2 * G) > top ? (jet - Math.sqrt(jet ** 2 - 2 * G * top)) / G : jet / G;
  return Math.max(2 * opening, JET_FROM * opening + (crater * craterShare(JET_FROM)) / jet + above);
}

/** Everything the page shows of one drop. */
export function figures(setup: Setup): DropjetFigures {
  checkSetup(setup);
  const { liquid } = setup;
  const speed = impactMs(setup);
  const radius = DROP_MM / 2000;
  const byRadius = speed ** 2 / (G * radius);
  const froude = byRadius / 2;
  const regime = (["none", "slow", "needle", "cavity"] as const)[reached(REGIMES[liquid], froude)];
  const phi = byRadius ** PHI_POWER;
  const crater = radius * ((8 / 3) * phi * byRadius) ** 0.25;
  const opening = CLOCK[CLOCK_STEPS] * Math.sqrt((XI * crater) / G);
  const [low, middle, high] = jetShares(liquid, froude).map((share) => share * speed);
  const thrown = liquid === "water" && froude >= DROPS[0][0] ? between(DROPS, froude)[0] : null;
  const [density, tension] = LIQUIDS[liquid];
  return {
    impact_ms: speed,
    froude,
    regime,
    crater_mm: 1000 * crater,
    crater_pct: regime !== "none" && byRadius >= FITTED_FROM ? 100 * phi : null,
    opening_ms: 1000 * opening,
    jet_ms: middle,
    jet_low_ms: low,
    jet_high_ms: high,
    times: middle / speed,
    rule_ms: RULE * Math.sqrt(tension / ((density * DROP_MM) / 1000)),
    drop_mm: thrown === null ? null : thrown * DROP_MM,
    drop_pct: thrown === null ? null : 100 * thrown ** 3 * (middle / speed) ** 2,
    rise_cm: regime === "slow" || regime === "cavity" ? (100 * middle ** 2) / (2 * G) : null,
    jet_from_ms: 1000 * JET_FROM * opening,
    end_ms: 1000 * endS(opening, crater, middle),
  };
}

/** The scene `tMs` after the impact, before it with a minus. */
export function moment(shown: DropjetFigures, tMs: number): Moment {
  if (tMs < 0) return { falling_mm: -shown.impact_ms * tMs, crater_mm: 0, tip_mm: null };
  const crater_mm = shown.crater_mm * craterShare(tMs / shown.opening_ms);
  const since = tMs - shown.jet_from_ms;
  if (shown.jet_ms <= 0 || since < 0) return { falling_mm: null, crater_mm, tip_mm: null };
  let tip = shown.jet_ms * since - shown.crater_mm * craterShare(JET_FROM);
  if (tip > 0) tip -= (G * (tip / shown.jet_ms) ** 2) / 2000;
  return { falling_mm: null, crater_mm, tip_mm: tip };
}
