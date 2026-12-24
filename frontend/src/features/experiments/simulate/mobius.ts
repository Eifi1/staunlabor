/**
 * The strip with one side, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/mobius_strip.py` — the rule of the
 * join, the pieces a cut leaves, the page's figures and the surface that is
 * drawn — held to it by `simulate.test.ts`. The engine's count of windings
 * (`linking`) and the shortest paper strip (`SHORTEST_CM`) stay in Python: they
 * prove and state, and the page only shows them.
 *
 * Why here: the ant walks and the scissors cut at 60 frames a second. A change
 * to the model is made in Python first.
 */

export const LENGTH_CM = 40.0;
export const WIDTH_CM = 5.0;
export const RADIUS_CM = LENGTH_CM / (2 * Math.PI);
export const TWISTS_MOST = 3;
export const CUTS = ["none", "third", "middle"] as const;
export const PULL_CM = 2.3;

export type Cut = (typeof CUTS)[number];
export type Vec3 = readonly [number, number, number];

/** The engine's `Strip`: the half-twists, the cut, the rounds made, how far the pieces are pulled apart. */
export interface Strip {
  twists: number;
  cut: Cut;
  way: number;
  apart: number;
}

/** The engine's `Piece`; `twists` is null where the piece is a knot. */
export interface Piece {
  lane_cm: number;
  width_cm: number;
  rounds: number;
  length_cm: number;
  sides: number;
  edges: number;
  edge_cm: number;
  twists: number | null;
}

/** The engine's `StripFigures`. */
export interface StripFigures {
  goal: number;
  closed: boolean;
  painted: number;
  pieces: Piece[];
  links: number;
  knotted: boolean;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

/** The engine's `Strip.__post_init__`: the same bounds, the same refusals. */
function checkStrip(s: Strip): void {
  if (!Number.isInteger(s.twists) || !within(s.twists, 0, TWISTS_MOST)) {
    throw new Error(`the half-twists are a whole number from 0 to ${TWISTS_MOST}`);
  }
  if (!CUTS.includes(s.cut)) throw new Error("the cut is none, at a third or down the middle");
  if (!within(s.way, 0, 2)) throw new Error("the way is 0 to 2 rounds");
  if (!within(s.apart, 0, 1)) throw new Error("the pieces are pulled apart by 0 to 1");
}

/** Where one is after a round: an odd number of half-twists swaps left with right, front with back. */
function home(twists: number, v: number, side: number): readonly [number, number] {
  return twists % 2 ? [-v, -side] : [v, side];
}

function roundsHome(twists: number, v: number, side = 0): number {
  let [place, face] = home(twists, v, side);
  let rounds = 1;
  while (Math.abs(place - v) > 1e-9 || face !== side) {
    [place, face] = home(twists, place, face);
    rounds += 1;
  }
  return rounds;
}

/** Where the paper is cut, seen across it, cm from the middle line. */
export function cutLines(twists: number, cut: Cut): number[] {
  if (cut === "none") return [];
  if (cut === "middle") return [0];
  const first = WIDTH_CM / 6;
  const met = home(twists, first, 1)[0];
  return met === first ? [first] : [met, first];
}

function pieceOf(twists: number, low: number, high: number): Piece {
  const lane = (low + high) / 2;
  const rounds = roundsHome(twists, lane);
  const own = rounds * twists;
  const one = own % 2 === 1 ? 1 : 2;
  const length = rounds * LENGTH_CM;
  const knot = twists === 1 ? 4 : null;
  return {
    lane_cm: lane,
    width_cm: high - low,
    rounds,
    length_cm: length,
    sides: one,
    edges: one,
    edge_cm: (2 * length) / one,
    twists: rounds === 1 ? twists : knot,
  };
}

/** The strip's pieces after the cut, the lane at the lowest `v` first. */
export function pieces(twists: number, cut: Cut): Piece[] {
  const bounds = [-WIDTH_CM / 2, ...cutLines(twists, cut), WIDTH_CM / 2];
  const out: Piece[] = [];
  for (let i = 1; i < bounds.length; i++) {
    const met = home(twists, (bounds[i - 1] + bounds[i]) / 2, 1)[0];
    if (!out.some((p) => p.rounds === 2 && Math.abs(p.lane_cm - met) < 1e-9)) {
      out.push(pieceOf(twists, bounds[i - 1], bounds[i]));
    }
  }
  return out;
}

/** Rounds until the walker (on his side of the paper) or the scissors close. */
export function goal(twists: number, cut: Cut): number {
  if (cut === "none") return roundsHome(twists, 0, 1);
  return roundsHome(twists, cutLines(twists, cut).at(-1)!);
}

function linksOf(twists: number, count: number): number {
  if (count === 1) return 0;
  return twists % 2 ? twists : twists / 2;
}

export function figures(s: Strip): StripFigures {
  checkStrip(s);
  const rounds = goal(s.twists, s.cut);
  const closed = s.way >= rounds;
  const now = pieces(s.twists, closed ? s.cut : "none");
  return {
    goal: rounds,
    closed,
    painted: s.cut === "none" ? Math.min(s.way, rounds) / 2 : 0,
    pieces: now,
    links: linksOf(s.twists, now.length),
    knotted: now[0].twists === null,
  };
}

/** How far off the middle line a piece is drawn; the one in the middle stays. */
export function laneCm(lane: number, apart: number): number {
  return Math.abs(lane) > 1e-9 ? lane + Math.sign(lane) * PULL_CM * apart : 0;
}

/** The point `v` cm off the middle line, `rounds` round from the join, cm. */
export function at(twists: number, rounds: number, v: number): Vec3 {
  const phi = 2 * Math.PI * rounds;
  const tilt = Math.PI / 2 + (twists * phi) / 2;
  const out = RADIUS_CM + v * Math.cos(tilt);
  return [out * Math.cos(phi), out * Math.sin(phi), v * Math.sin(tilt)];
}
