/**
 * What others do not see, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/colour_vision_types.py` — the plate's dots, their colours, what an eye without
 * L or without M cones makes of them, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the plate is repainted while the reader moves a slider. Sums over 280 dots, no time loop; the draws are
 * `stroop.ts`'s, as in the engine. A change to the model is made in Python first.
 */

import { draw } from "./stroop";

export type Triple = [number, number, number];
export type Eye = "all" | "no_l" | "no_m";
export type Cone = "L" | "M" | "S";

const TO_CONES: readonly Readonly<Triple>[] = [
  [17.8824, 43.5161, 4.11935],
  [3.45565, 27.1554, 3.86714],
  [0.0299566, 0.184309, 1.46709],
];
const TO_LIGHT: readonly Readonly<Triple>[] = [
  [0.080944, -0.130504, 0.116721],
  [-0.0102485, 0.0540194, -0.113615],
  [-0.000365294, -0.00412163, 0.693513],
];
const STANDS_FOR = { no_l: [2.02344, -2.52581], no_m: [0.494207, 1.24827] } as const;
const DRAWN_IN = { no_l: [0.992052, 0.003974], no_m: [0.957237, 0.0213814] } as const;
const GAMMA = 2.2;

/** Which cone each eye lacks: 0 is L, 1 is M, 2 is S. */
export const LACKS: Record<Eye, number | null> = { all: null, no_l: 0, no_m: 1 };
export const CONES: readonly Cone[] = ["L", "M", "S"];
const BASE: Readonly<Triple> = [0.4, 0.34, 0.18];
/** The greatest difference between number and ground, as a share of the cone's answer to the dots' brown. */
export const MOST: Record<Cone, number> = { L: 0.2, M: 0.2, S: 1.0 };
export const MOST_SPREAD = 0.3;

type Point = readonly [number, number];
const SIX: readonly Point[] = [
  [0.26, -0.54],
  [0.0, -0.48],
  [-0.22, -0.24],
  [-0.34, 0.1],
  [-0.3, 0.36],
  [-0.12, 0.54],
  [0.12, 0.54],
  [0.3, 0.38],
  [0.32, 0.16],
  [0.16, -0.02],
  [-0.1, -0.02],
  [-0.32, 0.14],
];
/** The digits' strokes in a field of radius 1, y downwards, in the engine's order: the first draw picks one. */
const STROKES: readonly (readonly [number, readonly Point[]])[] = [
  [
    2,
    [
      [-0.32, -0.3],
      [-0.2, -0.5],
      [0.0, -0.56],
      [0.2, -0.5],
      [0.32, -0.32],
      [0.28, -0.1],
      [-0.34, 0.56],
      [0.36, 0.56],
    ],
  ],
  [
    3,
    [
      [-0.32, -0.44],
      [-0.1, -0.56],
      [0.14, -0.54],
      [0.3, -0.38],
      [0.28, -0.18],
      [0.1, -0.03],
      [-0.08, -0.03],
      [0.1, -0.03],
      [0.32, 0.14],
      [0.34, 0.34],
      [0.18, 0.52],
      [-0.08, 0.56],
      [-0.34, 0.44],
    ],
  ],
  [
    4,
    [
      [0.42, 0.24],
      [-0.44, 0.24],
      [0.18, -0.6],
      [0.18, 0.6],
    ],
  ],
  [
    5,
    [
      [0.3, -0.56],
      [-0.26, -0.56],
      [-0.3, -0.08],
      [-0.04, -0.16],
      [0.2, -0.1],
      [0.34, 0.1],
      [0.34, 0.3],
      [0.18, 0.5],
      [-0.06, 0.56],
      [-0.34, 0.46],
    ],
  ],
  [6, SIX],
  [
    7,
    [
      [-0.34, -0.56],
      [0.34, -0.56],
      [-0.08, 0.56],
    ],
  ],
  [9, SIX.map(([x, y]) => [-x, -y] as const)],
];
const HALF_STROKE = 0.13;
const SIZES: readonly Point[] = [
  [0.056, 400],
  [0.044, 1200],
  [0.034, 2500],
  [0.025, 4500],
];
const GAP = 0.006;
export const MOST_SEED = 2 ** 32 - 1;
export const MOST_SHARE = 0.15;

/** The engine's `Setup`. */
export interface Setup {
  eye: Eye;
  cone: Cone;
  strength: number;
  spread: number;
  seed: number;
  l_share: number;
  m_share: number;
}

interface Dot {
  x: number;
  y: number;
  r: number;
  /** Whether it belongs to the number, and its place in the spread of brightness, −1 to 1. */
  number: boolean;
  light: number;
}

/** The engine's `ColourblindFigures`. */
export interface ColourblindFigures {
  digit: number;
  number_dots: number;
  dots: number;
  number: Triple;
  ground: Triple;
  apart: Triple;
  number_ink: Triple;
  ground_ink: Triple;
  told: boolean;
  brighter: number;
  men: number;
  women: number;
  carriers: number;
  both: number;
  crossed: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!(setup.eye in LACKS)) throw new Error("no such eye");
  if (!CONES.includes(setup.cone)) throw new Error("no such cone");
  if (!(setup.strength >= 0 && setup.strength <= 1)) throw new Error("the difference is 0 to 1 of the greatest");
  if (!(setup.spread >= 0 && setup.spread <= MOST_SPREAD)) {
    throw new Error(`the brightness spreads by 0 to ${MOST_SPREAD}`);
  }
  if (!Number.isInteger(setup.seed) || setup.seed < 0 || setup.seed > MOST_SEED) {
    throw new Error("a seed is a whole number from 0 to 2³² − 1");
  }
  if (![setup.l_share, setup.m_share].every((share) => share >= 0 && share <= MOST_SHARE)) {
    throw new Error(`a kind's share is 0 to ${MOST_SHARE}`);
  }
}

function times(matrix: readonly Readonly<Triple>[], v: Readonly<Triple>): Triple {
  const at = (k: number) => matrix[k][0] * v[0] + matrix[k][1] * v[1] + matrix[k][2] * v[2];
  return [at(0), at(1), at(2)];
}

function onStroke(points: readonly Point[], x: number, y: number): boolean {
  for (let i = 1; i < points.length; i += 1) {
    const [ax, ay] = points[i - 1];
    const dx = points[i][0] - ax;
    const dy = points[i][1] - ay;
    const along = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    const ex = x - ax - along * dx;
    const ey = y - ay - along * dy;
    if (ex * ex + ey * ey <= HALF_STROKE * HALF_STROKE) return true;
  }
  return false;
}

function lay(seed: number): { digit: number; dots: readonly Dot[] } {
  const [digit, strokes] = STROKES[Math.trunc(draw(seed, 0) * STROKES.length)];
  const dots: Dot[] = [];
  let index = 1;
  for (const [r, tries] of SIZES) {
    for (let i = 0; i < tries; i += 1) {
      const x = 2 * draw(seed, index) - 1;
      const y = 2 * draw(seed, index + 1) - 1;
      const light = 2 * draw(seed, index + 2) - 1;
      index += 3;
      if (x * x + y * y > (1 - r) * (1 - r)) continue;
      const taken = dots.some((d) => (x - d.x) * (x - d.x) + (y - d.y) * (y - d.y) < (r + d.r + GAP) * (r + d.r + GAP));
      if (!taken) dots.push({ x, y, r, number: onStroke(strokes, x, y), light });
    }
  }
  return { digit, dots };
}

/** The last plate laid: a slider that only changes its colours does not lay it again. */
let last: { seed: number; plate: ReturnType<typeof lay> } | null = null;

/** The plate's number and its dots: the large ones first, each at the first tried place where it touches none. */
export function plate(seed: number): ReturnType<typeof lay> {
  if (last?.seed !== seed) last = { seed, plate: lay(seed) };
  return last.plate;
}

/** The page's brown with one cone's answer changed by `share` of itself: a step along that cone's confusion line. */
export function moved(cone: Cone, share: number): Triple {
  const k = CONES.indexOf(cone);
  const by = share * times(TO_CONES, BASE)[k];
  const at = (row: number) => BASE[row] + by * TO_LIGHT[row][k];
  return [at(0), at(1), at(2)];
}

/** What the screen is to show for `light`, each channel 0 to 1 as a computer stores it: for an eye without L or M cones
 *  the colour that stands for all it takes for the same. */
export function seen(light: Readonly<Triple>, eye: Eye): Triple {
  let shown: Readonly<Triple> = light;
  if (eye !== "all") {
    const [factor, lift] = DRAWN_IN[eye];
    const answers = times(TO_CONES, [factor * light[0] + lift, factor * light[1] + lift, factor * light[2] + lift]);
    const lost = eye === "no_l" ? 0 : 1;
    const [other, short] = STANDS_FOR[eye];
    answers[lost] = other * answers[1 - lost] + short * answers[2];
    shown = times(TO_LIGHT, answers);
  }
  const stored = (channel: number) => Math.min(1, Math.max(0, channel)) ** (1 / GAMMA);
  return [stored(shown[0]), stored(shown[1]), stored(shown[2])];
}

/** The stored colour of a dot of the number or the ground, `light` its place in the spread, as `setup.eye` sees it. */
export function paint(setup: Setup, number: boolean, light: number): Triple {
  const half = (setup.strength * MOST[setup.cone]) / 2;
  const colour = moved(setup.cone, number ? half : -half);
  const factor = 1 + setup.spread * light;
  return seen([factor * colour[0], factor * colour[1], factor * colour[2]], setup.eye);
}

/** The page's numbers for `setup`. */
export function figures(setup: Setup): ColourblindFigures {
  checkSetup(setup);
  const { digit, dots } = plate(setup.seed);
  const half = (setup.strength * MOST[setup.cone]) / 2;
  const white = times(TO_CONES, [1, 1, 1]);
  const brown = times(TO_CONES, BASE);
  const shareOf = (part: number): Triple => {
    const answers = times(TO_CONES, moved(setup.cone, part));
    return [(100 * answers[0]) / white[0], (100 * answers[1]) / white[1], (100 * answers[2]) / white[2]];
  };
  const k = CONES.indexOf(setup.cone);
  const apart: Triple = [0, 0, 0];
  apart[k] = setup.strength * MOST[setup.cone];
  const p = setup.l_share;
  const q = setup.m_share;
  return {
    digit,
    number_dots: dots.filter((dot) => dot.number).length,
    dots: dots.length,
    number: shareOf(half),
    ground: shareOf(-half),
    apart,
    number_ink: paint(setup, true, 0),
    ground_ink: paint(setup, false, 0),
    told: setup.strength > 0 && LACKS[setup.eye] !== k,
    brighter: (apart[0] * brown[0] + apart[1] * brown[1]) / (brown[0] + brown[1]),
    men: p + q,
    women: p * p + q * q,
    carriers: 2 * (p + q) * (1 - p - q),
    both: (p + q) * (p + q),
    crossed: 2 * p * q,
  };
}
