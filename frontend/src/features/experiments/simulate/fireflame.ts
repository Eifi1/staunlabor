/**
 * The flame behind the net, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/flame_speed.py` (the burning speed, the
 * widest hole that stops the flame, Davy's gauze, where the flame is), held to
 * it by `simulate.test.ts`.
 *
 * Why here: the flame runs frame by frame and the figures follow the sliders at
 * once. Closed forms, no time loop. A change to the model is made in Python first.
 */

export const SPEEDS: readonly (readonly [number, number])[] = [
  [0.65, 12.0],
  [0.7, 16.7],
  [0.75, 21.5],
  [0.8, 25.8],
  [0.85, 29.6],
  [0.9, 32.7],
  [0.95, 34.9],
  [1.0, 36.4],
  [1.05, 37.2],
  [1.1, 37.0],
  [1.15, 35.6],
  [1.2, 32.7],
  [1.25, 28.3],
  [1.3, 23.0],
  [1.35, 18.9],
  [1.4, 15.6],
  [1.45, 13.3],
  [1.5, 11.6],
];
export const LIMITS_PCT = [5.0, 15.0] as const;
export const LIMIT_CM_S = 5.0;
export const AIR_OXYGEN = 0.20946;
export const OXYGEN_PER_METHANE = 2;
export const PECLET = 52.5;
export const DIFFUSIVITY_MM2_S = 22.39;
export const MEASURED: readonly (readonly [number, number])[] = [
  [7.2, 4.6],
  [8.5, 3.85],
  [9.8, 3.6],
  [11.0, 3.85],
  [12.5, 6.0],
];
export const DAVY_PER_INCH = 25;
export const DAVY_WIRE_INCH = 1 / 70;
export const INCH_MM = 25.4;
export const METHANE_PCT = [3.0, 17.0] as const;
export const HOLES_MM = [0.3, 8.0] as const;
export const LONGEST_S = 2.0;
export const ROOM_MM = 40.0;

/** The engine's `Setup`: methane in percent by volume, the hole's width, the time the gas has burnt. */
export interface Setup {
  methane_pct: number;
  hole_mm: number;
  passed_s: number;
}

/** The engine's `FlameFigures`. */
export interface FlameFigures {
  ratio: number;
  speed_cm_s: number | null;
  quench_mm: number | null;
  passes: boolean;
  front_mm: number;
  end_s: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ methane_pct, hole_mm, passed_s }: Setup): void {
  if (!(methane_pct >= METHANE_PCT[0] && methane_pct <= METHANE_PCT[1])) {
    throw new Error("the gas holds 3 to 17 percent of methane");
  }
  if (!(hole_mm >= HOLES_MM[0] && hole_mm <= HOLES_MM[1])) throw new Error("the holes are 0.3 to 8 mm wide");
  if (!(passed_s >= 0 && passed_s <= LONGEST_S)) throw new Error("the time passed is 0 to 2 s");
}

export function equivalence(methanePct: number): number {
  if (!(methanePct >= 0 && methanePct < 100)) throw new Error("a share of methane is 0 to below 100 percent");
  return ((methanePct / (100 - methanePct)) * OXYGEN_PER_METHANE) / AIR_OXYGEN;
}

export function burningCmS(methanePct: number): number | null {
  const ratio = equivalence(methanePct);
  if (!(methanePct >= LIMITS_PCT[0] && methanePct <= LIMITS_PCT[1])) return null;
  const points = [
    [equivalence(LIMITS_PCT[0]), LIMIT_CM_S],
    ...SPEEDS,
    [equivalence(LIMITS_PCT[1]), LIMIT_CM_S],
  ] as const;
  let k = 1;
  while (k < points.length - 1 && points[k][0] < ratio) k += 1;
  const [r0, s0] = points[k - 1];
  const [r1, s1] = points[k];
  return s0 + ((s1 - s0) * (ratio - r0)) / (r1 - r0);
}

export function quenchMm(speedCmS: number): number {
  if (!(speedCmS > 0)) throw new Error("a flame's speed is above zero");
  return (PECLET * DIFFUSIVITY_MM2_S) / (10 * speedCmS);
}

export function gauzeOpeningMm(perInch: number, wireInch: number): number {
  if (!(perInch > 0 && wireInch * perInch > 0 && wireInch * perInch < 1)) {
    throw new Error("the wires leave holes between them");
  }
  return INCH_MM * (1 / perInch - wireInch);
}

export function figures(setup: Setup): FlameFigures {
  checkSetup(setup);
  const ratio = equivalence(setup.methane_pct);
  const speed = burningCmS(setup.methane_pct);
  if (speed === null) {
    return { ratio, speed_cm_s: null, quench_mm: null, passes: false, front_mm: 0, end_s: 0 };
  }
  const quench = quenchMm(speed);
  const passes = setup.hole_mm > quench;
  const way = passes ? 2 * ROOM_MM : ROOM_MM;
  return {
    ratio,
    speed_cm_s: speed,
    quench_mm: quench,
    passes,
    front_mm: Math.min(way, 10 * speed * setup.passed_s),
    end_s: way / (10 * speed),
  };
}
