/**
 * How the cord of "Two nails, and one is not enough" lies and moves: its moments after a nail is pulled (`momentAt`) and
 * its way through the drawing (`strands`). Which turns undo each other is the port's (`simulate/picturenails.ts`); the
 * widths, heights and times here are the picture's own and mean nothing.
 */

import { unravel } from "./simulate/picturenails";

export type Point = readonly [number, number];

/** The scene in its own units: the nails' height, the cord's level at the picture, the hooks and the floor. */
export const SCENE = { width: 400, height: 352, nailY: 62, hookY: 224, hooks: [172, 228], floor: 344 } as const;
/** How far apart the nails stand, and the widest loop, by their number. */
const SPACING: Record<number, number> = { 2: 160, 3: 122, 4: 94 };
const WIDEST: Record<number, number> = { 2: 46, 3: 46, 4: 38 };
const NARROWEST = 17;
/** The levels between the nails and the picture on which the cord goes from one nail to the next. */
const LEVELS = { first: 119, last: 189, gap: 11, end: 199, start: 209 };

/** Seconds: a pulled nail's loops sinking, one pair of turns undoing itself, the fall. */
const DROP_S = 0.7;
const PAIR_S = 0.7;
const FALL_S = 0.6;

/** Where the cord stands: the turns still there by their places in the word, those sinking off a pulled nail, the pair
 *  undoing itself, and the fall; each `…By` runs from 0 to 1. */
interface Moment {
  live: number[];
  sinking: string;
  sunkBy: number;
  pair: readonly [number, number] | null;
  undoneBy: number;
  fallenBy: number;
}

/** What is on the wall: the word as wound, the nails gone before, and the one being pulled ("" where none is). */
export interface Pull {
  word: string;
  gone: string;
  pulling: string;
}

/** The turns there when the nail is pulled, and the pairs that then undo each other, by their places in the word. */
function course({ word, gone, pulling }: Pull) {
  const before = unravel(word, gone).left;
  const turns = before.map((place) => word[place]).join("");
  const { pairs, left } = unravel(turns, pulling);
  return { before, pairs: pairs.map(([i, j]) => [before[i], before[j]] as const), falls: left.length === 0 };
}

/** How long it takes until the cord is at rest again, s; naught where no nail is being pulled. */
export function lasts(pull: Pull): number {
  if (pull.pulling === "") return 0;
  const { pairs, falls } = course(pull);
  return DROP_S + PAIR_S * pairs.length + (falls ? FALL_S : 0);
}

/** The cord `clock` seconds after the nail was pulled. */
export function momentAt(pull: Pull, clock: number): Moment {
  const { before, pairs, falls } = course(pull);
  const still = { live: before, sinking: "", sunkBy: 0, pair: null, undoneBy: 0, fallenBy: 0 };
  if (pull.pulling === "") return { ...still, fallenBy: before.length === 0 ? 1 : 0 };
  if (clock < DROP_S) return { ...still, sinking: pull.pulling, sunkBy: clock / DROP_S };
  const on = before.filter((place) => pull.word[place].toLowerCase() !== pull.pulling);
  const done = Math.min(pairs.length, Math.floor((clock - DROP_S) / PAIR_S + 1e-9));
  const undone = new Set(pairs.slice(0, done).flat());
  const live = on.filter((place) => !undone.has(place));
  if (done < pairs.length)
    return { ...still, live, pair: pairs[done], undoneBy: Math.max(0, (clock - DROP_S) / PAIR_S - done) };
  const fallen = (clock - DROP_S - PAIR_S * pairs.length) / FALL_S;
  return { ...still, live, fallenBy: falls ? Math.min(1, Math.max(0, fallen)) : 0 };
}

/** The nails' places from left to right. */
export function nailsAt(nails: number): number[] {
  return Array.from({ length: nails }, (_, k) => SCENE.width / 2 + SPACING[nails] * (k - (nails - 1) / 2));
}

/** A piece of the cord: one turn (or a pair undoing itself) in its nail's colour, from the middle of the way before it to
 *  the middle of the way after it; and where an arrow shows which way round it goes. */
interface Strand {
  key: string;
  nail: number;
  points: Point[];
  arrow: { at: Point; clockwise: boolean } | null;
}

interface Loop {
  nail: number;
  x: number;
  radius: number;
  clockwise: boolean;
  /** Loops round this nail lie far enough apart for arrows. */
  roomy: boolean;
}

/** Every turn's loop: the later round the same nail, the wider. */
function loopsOf(word: string, nails: number): Loop[] {
  const places = nailsAt(nails);
  const names = "abcd";
  const seen = [0, 0, 0, 0];
  return [...word].map((turn) => {
    const nail = names.indexOf(turn.toLowerCase());
    const all = [...word.toLowerCase()].filter((other) => other === names[nail]).length;
    const step = Math.min(9, (WIDEST[nails] - NARROWEST) / Math.max(1, all - 1));
    seen[nail] += 1;
    return {
      nail,
      x: places[nail],
      radius: NARROWEST + step * (seen[nail] - 1),
      clockwise: turn === turn.toLowerCase(),
      roomy: step >= 7,
    };
  });
}

/** Round the nail from its foot on one side to its foot on the other, at height `y`. */
function round({ x, radius, clockwise }: Loop, y: number, flat = 1): Point[] {
  const steps = 20;
  return Array.from({ length: steps + 1 }, (_, k) => {
    const angle = Math.PI * (clockwise ? 1 - k / steps : k / steps);
    return [x + radius * Math.cos(angle), y - flat * radius * Math.sin(angle)] as const;
  });
}

const length = ([ax, ay]: Point, [bx, by]: Point) => Math.hypot(bx - ax, by - ay);

/** The first `share` of a way, by its length. */
function upTo(points: Point[], share: number): Point[] {
  let rest = share * points.slice(1).reduce((sum, p, k) => sum + length(points[k], p), 0);
  const out: Point[] = [points[0]];
  for (let k = 1; k < points.length; k++) {
    const [from, to] = [points[k - 1], points[k]];
    const long = length(from, to);
    if (long >= rest) {
      const t = long > 0 ? rest / long : 0;
      out.push([from[0] + t * (to[0] - from[0]), from[1] + t * (to[1] - from[1])]);
      return out;
    }
    rest -= long;
    out.push(to);
  }
  return out;
}

/** What is left of a loop drawing back by `by` from its far foot at `turn` to its near foot at `near`: the far leg first,
 *  then the round over the nail, then the near leg. Both cords of a pair pass over the nail at once. */
function drawnBack(loop: Loop, near: number, turn: number, by: number): Point[] {
  const arc = round(loop, SCENE.nailY);
  const [foot, end] = [arc[0][0], arc[arc.length - 1][0]];
  if (by < 0.25) return [[foot, near], ...arc, [end, turn + 4 * by * (SCENE.nailY - turn)]];
  if (by < 0.75) return [[foot, near], ...upTo(arc, 1.5 - 2 * by)];
  return [
    [foot, near],
    [foot, SCENE.nailY + (4 * by - 3) * (near - SCENE.nailY)],
  ];
}

/** The level on which the cord comes to the turn at `place`: each its own, so that no two ways hide each other. */
function levelOf(place: number, turns: number): number {
  const gap = Math.min(LEVELS.gap, (LEVELS.last - LEVELS.first) / Math.max(1, turns - 2));
  return LEVELS.first + gap * (place - 1);
}

/** The cord's way from the picture's left hook round the nails and back to its right hook, `lower` units further down
 *  with the picture. */
export function strands(word: string, nails: number, moment: Moment, lower: number): Strand[] {
  const loops = loopsOf(word, nails);
  const { live, pair, sinking } = moment;
  const steps = pair ? live.filter((place) => place !== pair[1]) : live;
  const levelIn = (k: number) => (k === 0 ? LEVELS.start : levelOf(steps[k], word.length));
  const pieces = steps.map((place, k) => {
    const loop = loops[place];
    const [enter, leave] = [levelIn(k), k === steps.length - 1 ? LEVELS.end : levelIn(k + 1)];
    if (pair && place === pair[0]) {
      const turn = levelOf(pair[1], word.length);
      const out = drawnBack(loop, enter, turn, moment.undoneBy);
      const home = drawnBack({ ...loops[pair[1]], clockwise: loop.clockwise }, leave, turn, moment.undoneBy);
      return { place, loop, points: [...out, ...home.reverse()], arrow: false };
    }
    const sinks = word[place].toLowerCase() === sinking;
    const by = sinks ? moment.sunkBy : 0;
    const y = SCENE.nailY + by * (enter - SCENE.nailY);
    const arc = round({ ...loop, radius: loop.radius * (1 - by) }, y, 1 - by);
    return {
      place,
      loop,
      points: [[arc[0][0], enter], ...arc, [arc[arc.length - 1][0], leave]] as Point[],
      arrow: loop.roomy && !sinks,
    };
  });
  const [left, right] = SCENE.hooks;
  const middle = (k: number): Point => {
    const [from, to] = [pieces[k].points.at(-1)!, pieces[k + 1].points[0]];
    return [(from[0] + to[0]) / 2, to[1]];
  };
  return pieces.map(({ place, loop, points, arrow }, k) => ({
    key: String(place),
    nail: loop.nail,
    points: [
      ...(k === 0
        ? ([
            [left, SCENE.hookY + lower],
            [left, LEVELS.start],
          ] as Point[])
        : [middle(k - 1)]),
      ...points,
      ...(k === pieces.length - 1
        ? ([
            [right, LEVELS.end],
            [right, SCENE.hookY + lower],
          ] as Point[])
        : [middle(k)]),
    ],
    arrow: arrow ? { at: [loop.x, SCENE.nailY - loop.radius] as const, clockwise: loop.clockwise } : null,
  }));
}
