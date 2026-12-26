/**
 * Water that climbs by itself, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/capillary_rise.py`
 * (how high the water stands in the tube and in the paper, where it ends, which tube is ahead), held to it by `simulate.test.ts`.
 *
 * Why here: the drawing and the charts follow the sliders and the clock at once. Closed forms and one search by halving, no time
 * loop. Not ported: the page's start, which it takes from the defaults. A change to the model is made in Python first.
 */

const TENSION_N_M = 0.0728;
const WATER_KG_M3 = 1000;
const GRAVITY = 9.81;
const VISCOSITY_PA_S = 1.0016e-3;

const PAPER_RADIUS_M = 64e-6;
const PAPER_THICK_M = 180e-6;
const PAPER_GAPS = 0.48;
const FLOW_M = 0.13;
const FLOW_S = 1800;

export const WIDTH_MM: readonly [number, number] = [0.03, 0.9];
export const ANGLE_DEG: readonly [number, number] = [0, 90];
export const DRYING_G: readonly [number, number] = [0, 200];
export const TIME_MIN: readonly [number, number] = [0, 120];

const BEST_SHARE = 0.6450074513345845;
const HALVINGS = 50;

/** The engine's `Race`: the tube's width, the contact angle, the drying of a side, the time since both touched the water. */
export interface Race {
  width_mm: number;
  angle_deg: number;
  drying_g: number;
  time_min: number;
}

/** The engine's `RaceFigures`. */
export interface RaceFigures {
  tube_end_cm: number;
  tube_cm: number;
  tube_most_min: number | null;
  paper_lift_cm: number;
  paper_end_cm: number;
  paper_cm: number;
  root_cm: number;
  speed_mm_min: number | null;
  best_mm: number | null;
  best_cm: number | null;
}

/** `h·dh/dt = a − b·h − c·h²`: the pull, the weight and the drying. */
interface Pace {
  a: number;
  b: number;
  c: number;
}

const within = (value: number, [lo, hi]: readonly [number, number]) => value >= lo && value <= hi;

/** The engine's `Race.__post_init__`: the same bounds, the same refusals. */
function checkRace(race: Race): void {
  if (!within(race.width_mm, WIDTH_MM)) throw new Error("the tube is 0.03 to 0.9 mm wide");
  if (!within(race.angle_deg, ANGLE_DEG)) throw new Error("the contact angle is 0 to 90 degrees");
  if (!within(race.drying_g, DRYING_G)) throw new Error("the paper gives off 0 to 200 g a square metre and hour");
  if (!within(race.time_min, TIME_MIN)) throw new Error("the page looks at 0 to 120 minutes");
}

const wetting = (angleDeg: number) => (angleDeg >= ANGLE_DEG[1] ? 0 : Math.cos((angleDeg * Math.PI) / 180));

/** Jurin's height. */
const ceilingM = (radiusM: number, wet: number) => (2 * TENSION_N_M * wet) / (WATER_KG_M3 * GRAVITY * radiusM);

function tubePace(radiusM: number, wet: number): Pace {
  const free = (TENSION_N_M * radiusM) / (4 * VISCOSITY_PA_S);
  return { a: free * wet, b: free / ceilingM(radiusM, 1), c: 0 };
}

function paperPace(wet: number, dryingG: number): Pace {
  const free = FLOW_M ** 2 / (2 * FLOW_S);
  return {
    a: free * wet,
    b: free / ceilingM(PAPER_RADIUS_M, 1),
    c: dryingG / 1000 / 3600 / (WATER_KG_M3 * PAPER_GAPS * PAPER_THICK_M),
  };
}

/** The height at which pull, weight and drying balance. */
const endM = ({ a, b, c }: Pace) => (2 * a) / (b + Math.sqrt(b ** 2 + 4 * a * c));

/** How long the water takes to `height`, below the end: the closed form by partial fractions. */
function timeS(pace: Pace, height: number): number {
  const { a, b, c } = pace;
  const end = endM(pace);
  let other = height;
  if (c > 0) {
    const second = a / (c * end);
    other = second * Math.log1p(height / second);
  }
  return (-end * Math.log1p(-height / end) - other) / Math.sqrt(b ** 2 + 4 * a * c);
}

function heightM(pace: Pace, seconds: number): number {
  if (pace.a === 0 || seconds === 0) return 0;
  let [low, high] = [0, endM(pace)];
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (timeS(pace, middle) < seconds) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

function bestWidthMm(seconds: number, wet: number): number {
  const done = -BEST_SHARE - Math.log1p(-BEST_SHARE);
  const lift = (2 * TENSION_N_M * wet) / (WATER_KG_M3 * GRAVITY);
  const speed = (TENSION_N_M * wet) / (2 * VISCOSITY_PA_S);
  return 2000 * ((2 * lift ** 2 * done) / (speed * seconds)) ** (1 / 3);
}

/** How high clean water stands in a clean glass tube `widthMm` wide after `seconds`, cm: the chart of the trick. */
export const tubeCm = (widthMm: number, seconds: number) => 100 * heightM(tubePace(widthMm / 2000, 1), seconds);

/** Jurin's height in such a tube, cm. */
export const tubeEndCm = (widthMm: number) => 100 * ceilingM(widthMm / 2000, 1);

export function figures(race: Race): RaceFigures {
  checkRace(race);
  const wet = wetting(race.angle_deg);
  const seconds = 60 * race.time_min;
  const tube = tubePace(race.width_mm / 2000, wet);
  const paper = paperPace(wet, race.drying_g);
  const here = heightM(paper, seconds);
  const moves = wet > 0 && seconds > 0;
  const best = moves ? bestWidthMm(seconds, wet) : null;
  return {
    tube_end_cm: 100 * endM(tube),
    tube_cm: 100 * heightM(tube, seconds),
    tube_most_min: wet > 0 ? timeS(tube, 0.9 * endM(tube)) / 60 : null,
    paper_lift_cm: 100 * ceilingM(PAPER_RADIUS_M, wet),
    paper_end_cm: 100 * endM(paper),
    paper_cm: 100 * here,
    root_cm: 100 * Math.sqrt(2 * paper.a * seconds),
    speed_mm_min: moves ? Math.max(0, 60_000 * (paper.a / here - paper.b - paper.c * here)) : null,
    best_mm: best,
    best_cm: best === null ? null : 100 * BEST_SHARE * ceilingM(best / 2000, wet),
  };
}
