/**
 * The thread from two liquids, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/nylon_drawing.py`: how much nylon
 * two liquids give where they touch, how many metres of thread that is, and what drawing does to it; held to it by `simulate.test.ts`.
 *
 * Why here: the thread follows the clock and the sliders at once. A change to the model is made in Python first.
 */

export const KIND_NAMES = ["six_ten", "six_six"] as const;
export type Kind = (typeof KIND_NAMES)[number];
/** The acid chloride's molar mass and that of a link of the chain, g/mol; the solid's density, kg/m³. */
const KINDS: Readonly<Record<Kind, readonly [number, number, number]>> = {
  six_ten: [239.136, 282.428, 1080],
  six_six: [183.028, 226.32, 1140],
};
const AMINE_G = 116.208;
const HCL_G = 36.458;
export const TAKER_NAMES = ["amine", "soda"] as const;
export type Taker = (typeof TAKER_NAMES)[number];
/** How many diamine molecules a link costs. */
const TAKERS: Readonly<Record<Taker, number>> = { amine: 2, soda: 1 };

export const ACID: readonly [number, number] = [0.05, 1.5];
export const AMINE: readonly [number, number] = [0.05, 2.5];
export const FINENESS: readonly [number, number] = [0.2, 50];
export const SPEED: readonly [number, number] = [0.1, 1];
export const STRETCH: readonly [number, number] = [1, 4];

/** Nagano and Uosumi, table 1: times its length, and the strengths measured, kg/mm². */
export const MEASURED: readonly (readonly [number, readonly number[]])[] = [
  [1, [2.8]],
  [1.5, [5.2, 4.5, 5.4, 4.9, 4.5]],
  [2, [7.9, 7.4, 6.7, 6.4, 7.2]],
  [2.5, [11.3, 10.5, 9.6, 7.8, 7.8]],
  [3, [12.5, 11.5, 9.1, 10.1]],
  [3.5, [13.8, 13, 13]],
  [4, [14.9, 14.9]],
];
/** 1 kg/mm² in MPa. */
export const KG_MM2 = 9.80665;
const PIECES = 24;
const LEAST_LEFT_G = 0.005;

/** The engine's `Setup`. */
export interface Setup {
  kind: Kind;
  acid_g: number;
  amine_g: number;
  taker: Taker;
  fineness_mg_m: number;
  speed_m_s: number;
  stretch: number;
}

/** The engine's `RopeFigures`. */
export interface RopeFigures {
  ends: "acid" | "amine" | "both";
  left_g: number;
  thread_g: number;
  length_m: number;
  time_s: number;
  hcl_mg: number;
  pulled_m: number;
  acid_mmol: number;
  amine_mmol: number;
  drawn_m: number;
  section_mm2: number;
  thickness_mm: number;
  strength_mpa: number | null;
  load_g: number | null;
  aligned: number;
  tilts_deg: number[];
}

/** Refuses what the engine's `Setup` refuses. */
function check(setup: Setup): void {
  if (!KIND_NAMES.includes(setup.kind)) throw new Error(`the kind is one of ${KIND_NAMES.join(", ")}`);
  if (!TAKER_NAMES.includes(setup.taker)) throw new Error(`the acid is taken up by one of ${TAKER_NAMES.join(", ")}`);
  const bounded: [string, number, readonly [number, number]][] = [
    ["the acid chloride, g,", setup.acid_g, ACID],
    ["the diamine, g,", setup.amine_g, AMINE],
    ["the thread, mg/m,", setup.fineness_mg_m, FINENESS],
    ["the speed, m/s,", setup.speed_m_s, SPEED],
    ["the drawing", setup.stretch, STRETCH],
  ];
  for (const [name, value, [low, high]] of bounded) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
}

const mean = (values: readonly number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;

/** The straight line of least squares through the measured means: strength undrawn and gain per length, MPa. */
function line(): [number, number] {
  const points = MEASURED.map(([stretch, values]) => [stretch - 1, KG_MM2 * mean(values)] as const);
  const x0 = mean(points.map(([x]) => x));
  const y0 = mean(points.map(([, y]) => y));
  const rise = points.reduce((sum, [x, y]) => sum + (x - x0) * (y - y0), 0);
  const slope = rise / points.reduce((sum, [x]) => sum + (x - x0) ** 2, 0);
  return [y0 - slope * x0, slope];
}

/** At what stress a thread of nylon 6,10 tears that was drawn to so many times its length, MPa. */
export function strengthMpa(stretch: number): number {
  const [undrawn, gain] = line();
  return undrawn + gain * (stretch - 1);
}

/** How far the pieces lie along the thread: (3⟨cos²θ⟩ − 1)/2. */
function alignedAt(stretch: number): number {
  const k = stretch ** 3 - 1;
  if (k < 1e-6) return (0.4 * k) / 2;
  return (((3 * (k + 1)) / k) * (1 - Math.atan(Math.sqrt(k)) / Math.sqrt(k)) - 1) / 2;
}

/** A piece's angle to the thread, degrees. */
function tilt(piece: number, stretch: number): number {
  const along = (piece + 0.5) / PIECES;
  return (Math.atan2(Math.sqrt(1 - along ** 2), along * stretch ** 1.5) * 180) / Math.PI;
}

/** Everything the page shows, `share` of the thread pulled. */
export function figures(setup: Setup, share = 1): RopeFigures {
  check(setup);
  if (!(share >= 0 && share <= 1)) throw new Error("the share of the thread is 0 to 1");
  const [acidGMol, linkGMol, density] = KINDS[setup.kind];
  const cost = TAKERS[setup.taker];
  const acid = (1000 * setup.acid_g) / acidGMol;
  const amine = (1000 * setup.amine_g) / AMINE_G;
  const links = Math.min(acid, amine / cost);
  const acidLeft = ((acid - links) * acidGMol) / 1000;
  const amineLeft = ((amine - cost * links) * AMINE_G) / 1000;
  const left = Math.max(acidLeft, amineLeft);
  const first = amineLeft > acidLeft ? "acid" : "amine";
  const threadG = (links * linkGMol) / 1000;
  const length = (1000 * threadG) / setup.fineness_mg_m;
  const section = setup.fineness_mg_m / density / setup.stretch;
  const strength = setup.kind === "six_ten" ? strengthMpa(setup.stretch) : null;
  return {
    ends: left < LEAST_LEFT_G ? "both" : first,
    left_g: left,
    thread_g: threadG,
    length_m: length,
    time_s: length / setup.speed_m_s,
    hcl_mg: 2 * links * HCL_G,
    pulled_m: length * share,
    acid_mmol: acid - links * share,
    amine_mmol: amine - cost * links * share,
    drawn_m: length * setup.stretch,
    section_mm2: section,
    thickness_mm: 2 * Math.sqrt(section / Math.PI),
    strength_mpa: strength,
    load_g: strength === null ? null : (1000 * strength * section) / KG_MM2,
    aligned: alignedAt(setup.stretch),
    tilts_deg: Array.from({ length: PIECES }, (_, i) => tilt(i, setup.stretch)),
  };
}
