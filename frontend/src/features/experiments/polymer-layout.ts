/**
 * Where each molecule lies in the drawn beaker: every small molecule has a place of its own,
 * and a chain winds away from that of its first link. Drawing only: no number of the page
 * depends on it, and real chains tangle far more tightly.
 *
 * A molecule keeps its place as long as nothing joins it, so on the slider only what
 * joins moves.
 */

import { BLUES, type Beaker } from "./simulate/polymer";

/** The room the molecules lie in, in the scene's units. */
export const BOX = { left: 62, right: 458, top: 112, foot: 324 };

/** A small molecule's length, the most a chain turns from link to link, and a branching's angle. */
const LONG = 7;
const TURN = 1.5;
const FORK = Math.PI / 3;

/** The strokes as SVG paths: the largest molecule's apart, and a dot at every free hand. */
interface Lines {
  red: string;
  blue: string;
  boldRed: string;
  boldBlue: string;
  free: string;
}

/** A way still to follow: the small molecule at it, where it starts and in which direction. */
interface Way {
  unit: number;
  x: number;
  y: number;
  heading: number;
}

/** A number in [0, 1) that belongs to a small molecule, the same at every drawing. */
const own = (unit: number, k: number) => {
  const v = Math.sin((unit + 1) * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

/** A small molecule's place: spread evenly by two irrational steps. */
const homeOf = (unit: number): readonly [number, number] => {
  const at = (step: number) => (0.5 + (unit + 1) * step) % 1;
  return [BOX.left + at(0.7548776662) * (BOX.right - BOX.left), BOX.top + at(0.569840291) * (BOX.foot - BOX.top)];
};

/** `heading` if a stroke that way stays in the beaker, or a way back towards its middle. */
function inside(x: number, y: number, heading: number, stray: number): number {
  const stays = (at: number) => {
    const [ex, ey] = [x + LONG * Math.cos(at), y + LONG * Math.sin(at)];
    return ex > BOX.left && ex < BOX.right && ey > BOX.top && ey < BOX.foot;
  };
  if (stays(heading)) return heading;
  const back = Math.atan2((BOX.top + BOX.foot) / 2 - y, (BOX.left + BOX.right) / 2 - x);
  return stays(back + stray) ? back + stray : back;
}

/** A point to a tenth of a unit; rounded, since `toFixed` is slow and the film draws thousands a frame. */
const tenth = (v: number) => Math.round(v * 10) / 10;
const at = (x: number, y: number) => `${tenth(x)},${tenth(y)}`;

/** Who holds whom, for each small molecule. */
function partners({ arms, joins }: Beaker): number[][] {
  const held: number[][] = arms.map(() => []);
  for (const [red, blue] of joins) {
    held[red].push(blue);
    held[blue].push(red);
  }
  return held;
}

/** Each molecule's first link: the one with the fewest hands taken, a chain's end. */
function firstLinks(beaker: Beaker, held: readonly number[][]): number[] {
  const first: number[] = beaker.sizes.map(() => -1);
  beaker.part_of.forEach((part, unit) => {
    if (first[part] < 0 || held[unit].length < held[first[part]].length) first[part] = unit;
  });
  return first;
}

/** One small molecule's strokes from where its way starts, and the ends of its other hands. */
function strokes(way: Way, arms: number): { path: string; ends: Way[] } {
  const { unit, x, y } = way;
  const heading = inside(x, y, way.heading, (own(unit, 1) - 0.5) * Math.PI);
  const to = (fx: number, fy: number, angle: number, long: number): Way => ({
    unit,
    x: fx + long * Math.cos(angle),
    y: fy + long * Math.sin(angle),
    heading: angle,
  });
  if (arms === 2) {
    const end = to(x, y, heading, LONG);
    return { path: `M${at(x, y)}L${at(end.x, end.y)}`, ends: [end] };
  }
  const mid = to(x, y, heading, LONG * 0.6);
  const ends = [-FORK, FORK].map((angle) => to(mid.x, mid.y, heading + angle, LONG * 0.6));
  return {
    path: `M${at(x, y)}L${at(mid.x, mid.y)}${ends.map((e) => `M${at(mid.x, mid.y)}L${at(e.x, e.y)}`).join("")}`,
    ends,
  };
}

/** Every molecule of the beaker as strokes, wound away from its first link. */
export function layOut(beaker: Beaker): Lines {
  const held = partners(beaker);
  const largest = beaker.sizes.indexOf(Math.max(...beaker.sizes));
  const lines: Lines = { red: "", blue: "", boldRed: "", boldBlue: "", free: "" };
  const drawn = new Set<number>();
  for (const first of firstLinks(beaker, held)) {
    const [x, y] = homeOf(first);
    const ways: Way[] = [{ unit: first, x, y, heading: own(first, 2) * 2 * Math.PI }];
    drawn.add(first);
    for (let way = ways.pop(); way; way = ways.pop()) {
      const { unit } = way;
      const { path, ends } = strokes(way, beaker.arms[unit]);
      // The first link has a hand where its way starts as well; every other one came in by it.
      const hands = unit === first ? [...ends, { ...way, heading: way.heading + Math.PI }] : ends;
      const next = held[unit].filter((other) => !drawn.has(other));
      hands.forEach((hand, k) => {
        if (k >= next.length) return;
        drawn.add(next[k]);
        const heading = hand.heading + (own(next[k], 3) - 0.5) * TURN;
        ways.push({ ...hand, unit: next[k], heading });
      });
      const free = beaker.arms[unit] - held[unit].length;
      for (const hand of hands.slice(hands.length - free)) lines.free += `M${at(hand.x, hand.y)}h0`;
      const bold = beaker.sizes[largest] > 1 && beaker.part_of[unit] === largest;
      if (unit < BLUES) lines[bold ? "boldBlue" : "blue"] += path;
      else lines[bold ? "boldRed" : "red"] += path;
    }
  }
  return lines;
}
