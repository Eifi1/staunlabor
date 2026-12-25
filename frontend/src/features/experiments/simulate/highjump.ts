/**
 * Backwards over the bar, in the browser: a port of `backend/staunlabor/domain/experiments/fosbury_flop.py` — the centre of mass on its
 * parabola, a body of eight pieces that bends and folds and turns with an angular momentum that stays the same, the highest bar its
 * back does not touch, and the body at any moment — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing moves at 60 frames a second, and two charts work out some twenty jumps each while a slider is dragged. A
 * change to the model is made in Python first.
 */

import { G } from "./constants";

const TAKEOFF_M = 1.35;
const ACROSS_M_S = 2.67;
const TALL_M = 1.94;
const TABLE_M = 1.741;
const LENGTHS_M = [0.2429, 0.2421, 0.2155, 0.1457, 0.4222, 0.434, 0.19];
const SHARES_PCT = [6.94, 15.96, 16.33, 11.17, 28.32, 8.66, 2.74];
const CENTRES = [0.5002, 0.5066, 0.4502, 0.6115, 0.4095, 0.4395, 0.25];
const GYRATIONS = [0.315, 0.32, 0.383, 0.551, 0.329, 0.246, 0.33];
const ARM_PCT = 9.88;
const ARM_M = 0.64;
const ARM_CENTRE = 0.468;
const ARM_GYRATION = 0.279;
const SHOULDER = 0.36;
const HALF_THICK_M = [0.09, 0.09, 0.12, 0.11, 0.12, 0.075, 0.045, 0.035];
const UNBEND_S = 0.2;
const FOLD_DEG = 60;
const RISE_STEPS = 110;
const FALL_STEPS = 150;
const AFTER_S = 0.6;
const FINE = 12;
const LYING_M = 1.3;

export type Point = [number, number];

/** The engine's `Jump`. */
export interface Jump {
  bend_deg: number;
  knee_deg: number;
  unbend_s: number;
  speed_m_s: number;
  peak_cm: number;
  bar_cm: number;
}

/** The engine's `Figures`. */
export interface HighjumpFigures {
  peak_m: number;
  clear_m: number;
  over_m: number;
  part: number;
  worst_s: number;
  hips_m: number;
  board_m: number;
  upright_m: number;
  turn_deg_s: number;
  cleared: boolean;
  hit_s: number | null;
  start_s: number;
  end_s: number;
  turns: number[];
}

/** The engine's `Pose`. */
export interface Pose {
  back: Point[];
  belly: Point[];
  arm: [Point, Point];
  centre: Point;
  below: number;
}

/** A piece: mass share, place, turn, radius of gyration. */
type Piece = [number, number, number, number, number];

interface Body {
  points: Point[];
  ways: number[];
  arm: [Point, Point];
  pieces: Piece[];
}

/** A place of the back that goes through the bar's plane: how high over the centre's peak, when, next to which point. */
type Crossing = [number, number, number];

const within = (x: number, low: number, high: number) => Number.isFinite(x) && x >= low && x <= high;
const radians = (degrees: number) => (degrees * Math.PI) / 180;
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/** The engine's `Jump.__post_init__`: the same bounds, the same refusals. */
function checkJump(j: Jump): void {
  if (!within(j.bend_deg, 0, 100)) throw new Error("the body bends 0 to 100 degrees");
  if (!within(j.knee_deg, 0, 100)) throw new Error("the knees bend 0 to 100 degrees");
  if (!within(j.unbend_s, -0.2, 0.3)) throw new Error("the body unbends from 0.2 s before to 0.3 s after the peak");
  if (!within(j.speed_m_s, 3.4, 4.8)) throw new Error("the speed upwards is 3.4 to 4.8 m/s");
  if (!within(j.peak_cm, -20, 20)) throw new Error("the peak lies at most 20 cm before or behind the bar");
  if (!within(j.bar_cm, 150, 260)) throw new Error("the bar lies 150 to 260 cm high");
}

/** From 0 to 1 without a jolt. */
function smooth(x: number): number {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
}

/** How far hips, each joint of the spine, and knees are bent `t` after the peak, radians. */
function bends(jump: Jump, t: number): [number, number, number] {
  const up = jump.speed_m_s / G;
  const bent = smooth((t + up) / up);
  const back = smooth((t - jump.unbend_s) / UNBEND_S);
  const joint = radians(jump.bend_deg / 4) * bent * (1 - back);
  return [joint - radians(FOLD_DEG) * back, joint, radians(jump.knee_deg) * bent * (1 - back)];
}

/** The posture with these bends, about its centre of mass; the way along the body points to the head. */
function bodyOf(hip: number, joint: number, knee: number): Body {
  const scale = TALL_M / TABLE_M;
  const turns = [-3 * joint, -2 * joint, -joint, 0, hip, hip + knee, hip + knee];
  const points: Point[] = Array.from({ length: 8 }, () => [0, 0]);
  for (const k of [3, 2, 1, 0]) {
    const [x, y] = points[k + 1];
    const length = scale * LENGTHS_M[k];
    points[k] = [x + length * Math.cos(turns[k]), y + length * Math.sin(turns[k])];
  }
  for (const k of [4, 5, 6]) {
    const [x, y] = points[k];
    const length = scale * LENGTHS_M[k];
    points[k + 1] = [x - length * Math.cos(turns[k]), y - length * Math.sin(turns[k])];
  }
  const pieces: Piece[] = turns.map((turn, k) => {
    const [[x, y], [x2, y2]] = [points[k], points[k + 1]];
    const at = CENTRES[k];
    return [SHARES_PCT[k] / 100, x + at * (x2 - x), y + at * (y2 - y), turn, GYRATIONS[k] * LENGTHS_M[k] * scale];
  });
  const [[x, y], [x2, y2]] = [points[1], points[2]];
  const shoulder: Point = [x + SHOULDER * (x2 - x), y + SHOULDER * (y2 - y)];
  const along = Math.atan2(shoulder[1], shoulder[0]);
  const arm = scale * ARM_M;
  const hand: Point = [shoulder[0] - arm * Math.cos(along), shoulder[1] - arm * Math.sin(along)];
  const [mx, my] = [0, 1].map((k) => shoulder[k] + ARM_CENTRE * (hand[k] - shoulder[k]));
  pieces.push([ARM_PCT / 100, mx, my, along, ARM_GYRATION * arm]);
  const cx = sum(pieces.map((p) => p[0] * p[1]));
  const cy = sum(pieces.map((p) => p[0] * p[2]));
  const centred = ([px, py]: Point): Point => [px - cx, py - cy];
  return {
    points: points.map(centred),
    ways: [turns[0], ...turns.slice(1).map((turn, k) => (turns[k] + turn) / 2), turns[6]],
    arm: [centred(shoulder), centred(hand)],
    pieces: pieces.map(([m, px, py, turn, r]) => [m, px - cx, py - cy, turn, r]),
  };
}

function timesOf(jump: Jump): number[] {
  const up = jump.speed_m_s / G;
  const rise = Array.from({ length: RISE_STEPS + 1 }, (_, k) => -up * (1 - k / RISE_STEPS));
  return [...rise, ...Array.from({ length: FALL_STEPS }, (_, k) => (AFTER_S * (k + 1)) / FALL_STEPS)];
}

/** The body's turn at every step, from an angular momentum that brings it from upright at take-off to flat at the peak. */
function turned(bodies: Body[], times: number[]): number[] {
  const [momentum, own] = [[0], [0]];
  const inertias = bodies.map((body) => sum(body.pieces.map(([m, x, y, , r]) => m * (x * x + y * y + r * r))));
  for (let k = 1; k < times.length; k += 1) {
    const next = bodies[k].pieces;
    const moved = sum(
      bodies[k - 1].pieces.map(([m, x, y, turn, r], i) => {
        const [, x2, y2, turn2] = next[i];
        return m * (x * y2 - y * x2 + r * r * (turn2 - turn));
      }),
    );
    const inertia = (inertias[k - 1] + inertias[k]) / 2;
    momentum.push(momentum[k - 1] + (times[k] - times[k - 1]) / inertia);
    own.push(own[k - 1] - moved / inertia);
  }
  const share = (own[RISE_STEPS] + Math.PI / 2) / momentum[RISE_STEPS];
  return momentum.map((a, k) => Math.PI / 2 - share * a + own[k]);
}

/** A point of the body `t` after the peak: from the bar's plane, and above the centre's highest point. */
function placed(jump: Jump, t: number, turn: number, [x, y]: Point): Point {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return [ACROSS_M_S * t + jump.peak_cm / 100 + x * c - y * s, x * s + y * c - (G * t * t) / 2];
}

/** The line of the back (`side` −1) or the belly (+1), half the thickness off the eight points. */
const skin = (body: Body, side: number): Point[] =>
  body.points.map(([x, y], k) => [
    x - side * HALF_THICK_M[k] * Math.sin(body.ways[k]),
    y + side * HALF_THICK_M[k] * Math.cos(body.ways[k]),
  ]);

/** Every place of the back that goes through the bar's plane: the eight points and `FINE` steps between each two. A stretch whose
 *  ends stay on one side of the plane has none, and is passed over: the engine looks at each, with the same result. */
function crossingsOf(jump: Jump, bodies: Body[], times: number[], turns: number[]): Crossing[] {
  const found: Crossing[] = [];
  let before: Point[] = [];
  times.forEach((t, i) => {
    const line = skin(bodies[i], -1).map((point) => placed(jump, t, turns[i], point));
    const step = t > 0 ? AFTER_S / FALL_STEPS : jump.speed_m_s / G / RISE_STEPS;
    for (let k = 1; k < before.length; k += 1) {
      const [a, b, a2, b2] = [before[k - 1], before[k], line[k - 1], line[k]];
      const behind = a[0] < 0;
      if (b[0] < 0 === behind && a2[0] < 0 === behind && b2[0] < 0 === behind) continue;
      // The first point of a stretch is the last of the one before.
      for (let n = k === 1 ? 0 : 1; n <= FINE; n += 1) {
        const x = a[0] + ((b[0] - a[0]) * n) / FINE;
        const x2 = a2[0] + ((b2[0] - a2[0]) * n) / FINE;
        if (x < 0 === x2 < 0) continue;
        const y = a[1] + ((b[1] - a[1]) * n) / FINE;
        const y2 = a2[1] + ((b2[1] - a2[1]) * n) / FINE;
        const share = x / (x - x2);
        found.push([y + share * (y2 - y), t - (1 - share) * step, k - 1 + (n < FINE / 2 ? 0 : 1)]);
      }
    }
    before = line;
  });
  return found;
}

function overBar(jump: Jump): { crossings: Crossing[]; bodies: Body[]; turns: number[]; worst: Crossing } {
  const times = timesOf(jump);
  const bodies = times.map((t) => bodyOf(...bends(jump, t)));
  const turns = turned(bodies, times);
  const crossings = crossingsOf(jump, bodies, times, turns);
  const worst = crossings.reduce((low, one) => (one[0] < low[0] ? one : low));
  return { crossings, bodies, turns, worst };
}

const peakOf = (jump: Jump) => TAKEOFF_M + jump.speed_m_s ** 2 / (2 * G);

/** How far the highest bar the back does not touch lies over the centre's peak, m: `figures().over_m` alone, for the chart. */
export const overM = (jump: Jump) => overBar(jump).worst[0];

export function figures(jump: Jump): HighjumpFigures {
  checkJump(jump);
  const { crossings, bodies, turns, worst } = overBar(jump);
  const [over, when, part] = worst;
  const up = jump.speed_m_s / G;
  const peak = peakOf(jump);
  const hits = crossings.filter(([height]) => peak + height < jump.bar_cm / 100).map(([, t]) => t);
  return {
    peak_m: peak,
    clear_m: peak + over,
    over_m: over,
    part,
    worst_s: when,
    hips_m: bodies[RISE_STEPS].points[4][1],
    board_m: peak + overM({ ...jump, bend_deg: 0, knee_deg: 0, unbend_s: 0.3 }),
    upright_m: peak + bodyOf(0, 0, 0).points[6][0] - TALL_M + (sum(LENGTHS_M.slice(0, 6)) * TALL_M) / TABLE_M,
    turn_deg_s: 90 / up,
    cleared: hits.length === 0,
    hit_s: hits.length === 0 ? null : Math.min(...hits),
    start_s: -up,
    end_s: Math.sqrt((2 * (peak - LYING_M)) / G),
    turns,
  };
}

/** The body `t` seconds after the peak, its turn read between two steps of `turns`. */
export function pose(jump: Jump, turns: number[], t: number): Pose {
  const up = jump.speed_m_s / G;
  if (!within(t, -up, AFTER_S)) throw new Error("the moment lies between take-off and 0.6 s after the peak");
  const at = t < 0 ? (1 + t / up) * RISE_STEPS : RISE_STEPS + (t / AFTER_S) * FALL_STEPS;
  const k = Math.min(Math.floor(at), turns.length - 2);
  const turn = turns[k] + (at - k) * (turns[k + 1] - turns[k]);
  const body = bodyOf(...bends(jump, t));
  const peak = peakOf(jump);
  const place = (point: Point): Point => {
    const [x, y] = placed(jump, t, turn, point);
    return [x, peak + y];
  };
  return {
    back: skin(body, -1).map(place),
    belly: skin(body, 1).map(place),
    arm: [place(body.arm[0]), place(body.arm[1])],
    centre: place([0, 0]),
    below: sum(body.pieces.filter(([, x, y]) => place([x, y])[1] < jump.bar_cm / 100).map(([m]) => m)),
  };
}
