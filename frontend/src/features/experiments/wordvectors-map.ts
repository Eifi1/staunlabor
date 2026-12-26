/**
 * Where everything stands on the map of "King minus man plus woman": the sheet's counts to the drawing's units, and a place for each
 * word's name off the dots and off the other names. No drawing and no words here; `wordvectors-views.tsx` draws what this lays out.
 */

import type { Reckoning } from "./simulate/wordvectors";

export const MAP = { width: 420, height: 330, font: 12.5 } as const;
/** The room kept free at the sides, for the names. */
const MARGIN = { x: 70, y: 34 } as const;
const DOT = 6;

export interface Spot {
  x: number;
  y: number;
}

/** A name's place: its text's anchor and the box it fills. */
interface Label extends Spot {
  anchor: "start" | "middle" | "end";
  /** Too far from its dot to be read without a line. */
  far: boolean;
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Letters are a little over half as wide as high, Chinese signs as wide as high. */
const widthOf = (text: string) =>
  [...text].reduce((sum, sign) => sum + (sign.charCodeAt(0) > 0x2e7f ? 1 : 0.58), 0) * MAP.font;

/** Where a name may stand round its dot, the best place first. */
const ROUND: readonly (readonly [number, number, Label["anchor"]])[] = [
  // Clear of the ring round the answer and of the result's diamond.
  [13, 4, "start"],
  [-13, 4, "end"],
  [0, -13, "middle"],
  [0, 22, "middle"],
  [8, -8, "start"],
  [-8, -8, "end"],
  [8, 17, "start"],
  [-8, 17, "end"],
  [0, -24, "middle"],
  [0, 33, "middle"],
  // Further off, with a line to the dot.
  [18, -20, "start"],
  [-18, -20, "end"],
  [18, 29, "start"],
  [-18, 29, "end"],
  [26, -34, "start"],
  [-26, -34, "end"],
  [26, 43, "start"],
  [-26, 43, "end"],
  [0, -40, "middle"],
  [0, 49, "middle"],
];
/** From this place on a line joins the name to its dot. */
const FAR = 8;

function boxOf({ x, y, anchor }: Omit<Label, "far">, wide: number): Box {
  const left = anchor === "start" ? x : anchor === "end" ? x - wide : x - wide / 2;
  return { left, right: left + wide, top: y - MAP.font * 0.85, bottom: y + MAP.font * 0.3 };
}

const shared = (p: Box, q: Box) =>
  Math.max(0, Math.min(p.right, q.right) - Math.max(p.left, q.left)) *
  Math.max(0, Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top));

/** How much of a box lies outside the drawing. */
const outside = (box: Box) =>
  (box.right - box.left) * (box.bottom - box.top) -
  shared(box, { left: 3, right: MAP.width - 3, top: 3, bottom: MAP.height - 3 });

/** The words' dots and the result's, in the drawing's units, one scale for both directions. */
export function layOut({ sheet, spot }: Reckoning): { dots: Spot[]; result: Spot } {
  const all = [...sheet.map(([x, y]) => [x, y]), spot];
  const [xs, ys] = [all.map(([x]) => x), all.map(([, y]) => y)];
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [low, high] = [Math.min(...ys), Math.max(...ys)];
  const unit = Math.min((MAP.width - 2 * MARGIN.x) / (right - left), (MAP.height - 2 * MARGIN.y) / (high - low));
  const place = ([x, y]: readonly number[]): Spot => ({
    x: MAP.width / 2 + unit * (x - (left + right) / 2),
    y: MAP.height / 2 - unit * (y - (low + high) / 2),
  });
  return { dots: sheet.map(place), result: place(spot) };
}

/** A place for every name, one after the other, where it covers the least of dots and names already set. */
export function labels(spots: readonly Spot[], names: readonly string[]): Label[] {
  const dots = spots.map(({ x, y }) => ({ left: x - DOT, right: x + DOT, top: y - DOT, bottom: y + DOT }));
  const taken: Box[] = [];
  return spots.map(({ x, y }, i) => {
    const wide = widthOf(names[i]);
    const choices = ROUND.map(([dx, dy, anchor], rank) => {
      const label: Label = { x: x + dx, y: y + dy, anchor, far: rank >= FAR };
      const box = boxOf(label, wide);
      const covered = [...taken, ...dots].reduce((sum, other) => sum + shared(box, other), 0);
      return { label, box, cost: covered + 3 * outside(box) + 0.6 * rank };
    });
    const best = choices.reduce((least, choice) => (choice.cost < least.cost ? choice : least));
    taken.push(best.box);
    return best.label;
  });
}
