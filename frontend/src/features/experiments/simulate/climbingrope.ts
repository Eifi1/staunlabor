/**
 * Two falls into a climbing rope, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/climbing_fall.py` — the rope as an
 * undamped spring whose stiffness is shared out over its length, its greatest
 * pull, its stretch, and the fall's course down to the lowest point — held to
 * it by `simulate.test.ts`.
 *
 * Why here: every slider and every moment of the film asks anew. A change to the
 * model is made in Python first.
 */

const G = 9.80665;

/** The static rope: what 100 kg more, from a preload of 50 to 150 kg, stretch by 2.5 %. */
export const STATIC_KN = (100 * G) / 0.025 / 1000;
/** The standard's drop: the weight, the fall and the rope. */
export const TEST_KG = 80;
export const TEST_FALL_M = 4.6;
export const TEST_ROPE_M = 2.6;

export const LEAST_ROPE_M = 1;
export const MOST_ROPE_M = 40;
/** No fall is deeper than twice the rope. */
export const MOST_FACTOR = 2;
export const LEAST_KG = 40;
export const MOST_KG = 120;
export const LEAST_KN = 20;
export const MOST_KN = 80;

/** The engine's `Setup`. */
export interface Setup {
  left_rope_m: number;
  left_fall_m: number;
  right_rope_m: number;
  right_fall_m: number;
  mass_kg: number;
  stiffness_kn: number;
}

/** The engine's `Drop`. */
export interface Drop {
  factor: number;
  fall_s: number;
  speed_m_s: number;
  peak_kn: number;
  stretch_m: number;
  brake_s: number;
}

/** The engine's `Figures`. */
export interface FallFigures {
  left: Drop;
  right: Drop;
  test_kn: number;
  test_stretch: number;
}

/** The engine's bounds, refused in its words. */
function checkSetup(setup: Setup): void {
  const within = (v: number, lo: number, hi: number) => Number.isFinite(v) && lo <= v && v <= hi;
  const falls = [
    [setup.left_rope_m, setup.left_fall_m],
    [setup.right_rope_m, setup.right_fall_m],
  ];
  for (const [rope, fall] of falls) {
    if (!within(rope, LEAST_ROPE_M, MOST_ROPE_M)) throw new Error("a rope is 1 to 40 m long");
    if (!within(fall, 0, MOST_FACTOR * rope)) throw new Error("a fall is at most twice as deep as the rope is long");
  }
  if (!within(setup.mass_kg, LEAST_KG, MOST_KG)) throw new Error("the weight is 40 to 120 kg");
  if (!within(setup.stiffness_kn, LEAST_KN, MOST_KN)) throw new Error("the rope's stiffness is 20 to 80 kN");
}

/** `F = m·g + √((m·g)² + 2·m·g·M·f)`: the rope's greatest pull. */
export function peakKn(massKg: number, stiffnessKn: number, factor: number): number {
  const weight = (massKg * G) / 1000;
  return weight + Math.sqrt(weight * weight + 2 * weight * stiffnessKn * factor);
}

/** `ω = √(M/(m·L))`: how fast the weight would swing on this rope, radians a second. */
function pace(massKg: number, stiffnessKn: number, ropeM: number): number {
  return Math.sqrt((1000 * stiffnessKn) / (massKg * ropeM));
}

/** From the rope straight to the lowest point: `(π − atan(ω·v/g))/ω`. */
function brakeS(massKg: number, stiffnessKn: number, ropeM: number, fallM: number): number {
  const omega = pace(massKg, stiffnessKn, ropeM);
  return (Math.PI - Math.atan((omega * Math.sqrt(2 * G * fallM)) / G)) / omega;
}

/** The rope's pull `tS` after it was straight: `m·g·(1 − cos ωt) + m·v·ω·sin ωt`. */
export function pullKn(massKg: number, stiffnessKn: number, ropeM: number, fallM: number, tS: number): number {
  const omega = pace(massKg, stiffnessKn, ropeM);
  const speed = Math.sqrt(2 * G * fallM);
  return (massKg * (G * (1 - Math.cos(omega * tS)) + speed * omega * Math.sin(omega * tS))) / 1000;
}

/** `tS` after the weight was let go: how far it is below the rope's fixed point (above it, less than naught), m, and
 *  the rope's pull, kN. From the lowest point on it stays there: the model ends. */
export function moment(
  massKg: number,
  stiffnessKn: number,
  ropeM: number,
  fallM: number,
  tS: number,
): [number, number] {
  const free = Math.sqrt((2 * fallM) / G);
  if (tS < free) return [ropeM - fallM + (G * tS * tS) / 2, 0];
  const into = Math.min(tS - free, brakeS(massKg, stiffnessKn, ropeM, fallM));
  const pull = pullKn(massKg, stiffnessKn, ropeM, fallM, into);
  return [ropeM * (1 + pull / stiffnessKn), pull];
}

/** One fall's numbers. */
function drop(massKg: number, stiffnessKn: number, ropeM: number, fallM: number): Drop {
  const peak = peakKn(massKg, stiffnessKn, fallM / ropeM);
  return {
    factor: fallM / ropeM,
    fall_s: Math.sqrt((2 * fallM) / G),
    speed_m_s: Math.sqrt(2 * G * fallM),
    peak_kn: peak,
    stretch_m: (ropeM * peak) / stiffnessKn,
    brake_s: brakeS(massKg, stiffnessKn, ropeM, fallM),
  };
}

/** The page's numbers: both falls, and the rope in the standard's drop. */
export function figures(setup: Setup): FallFigures {
  checkSetup(setup);
  const test = peakKn(TEST_KG, setup.stiffness_kn, TEST_FALL_M / TEST_ROPE_M);
  return {
    left: drop(setup.mass_kg, setup.stiffness_kn, setup.left_rope_m, setup.left_fall_m),
    right: drop(setup.mass_kg, setup.stiffness_kn, setup.right_rope_m, setup.right_fall_m),
    test_kn: test,
    test_stretch: test / setup.stiffness_kn,
  };
}
