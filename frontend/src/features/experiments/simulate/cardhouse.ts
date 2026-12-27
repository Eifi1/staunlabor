/**
 * The house of cards, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/house_of_cards.py` —
 * the loads on the ridges of its lowest storey, the friction its feet need, how high a house these frictions allow — held
 * to it by `simulate.test.ts`.
 *
 * Why here: the drawing, the chart and the status follow every slider at once. A change to the model is made in Python
 * first.
 */

const CARD_CM = 8.8;
export const LEAN_DEG: [number, number] = [5.0, 40.0];
export const FRICTION: [number, number] = [0.05, 1.0];
export const WIDEST_DEG = 30.0;
export const MOST_STOREYS = 8;

/** The engine's `Setup`: the lean from the vertical, the frictions on the table and on a laid card, the storeys. */
export interface Setup {
  lean_deg: number;
  table: number;
  card: number;
  storeys: number;
}

/** The engine's `Figures`. */
export interface CardhouseFigures {
  needed: number;
  upstairs: number | null;
  holds: boolean;
  gives: "table" | "card" | null;
  bare: number;
  ceiling: number;
  tallest: number;
  any_height: boolean;
  any_deg: number;
  cards: number;
  height_cm: number;
  load: number;
  press: number;
  push: number;
  span: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [number, [number, number], string][] = [
    [s.lean_deg, LEAN_DEG, "the cards lean 5 to 40 degrees"],
    [s.table, FRICTION, "the friction on the table is 0.05 to 1"],
    [s.card, FRICTION, "the friction on a card is 0.05 to 1"],
  ];
  for (const [value, [low, high], what] of bounds) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(what);
  }
  if (!(Number.isInteger(s.storeys) && s.storeys >= 1 && s.storeys <= MOST_STOREYS)) {
    throw new Error("the house has 1 to 8 whole storeys");
  }
  if (s.storeys > 1 && s.lean_deg > WIDEST_DEG) {
    throw new Error("a laid card reaches from ridge to ridge up to 30 degrees");
  }
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** `tan θ`: how far out a card's foot stands for one up. */
export function slope(leanDeg: number): number {
  return Math.tan(radians(leanDeg));
}

/** The load on each ridge of the lowest storey, in weights of a card, worked down from the bare pair at the top. */
export function ridgeLoads(storeys: number): number[] {
  let loads = [0];
  for (let k = 1; k < storeys; k++) {
    const down = loads.map((load) => 1 + load / 2 + 0.5);
    loads = [...down, 0].map((right, i) => (i > 0 ? down[i - 1] : 0) + right);
  }
  return loads;
}

/** `tan θ·(1 + A)/(2 + A)`: the least friction with which a pair stands under `A` weights of a card. */
export function needed(leanDeg: number, load: number): number {
  return (slope(leanDeg) * (1 + load)) / (2 + load);
}

/** What the busiest pair of a house's lowest storey needs. */
export function baseNeed(leanDeg: number, storeys: number): number {
  return needed(leanDeg, Math.max(...ridgeLoads(storeys)));
}

function givesAt(s: Setup, storeys: number): "table" | "card" | null {
  if (baseNeed(s.lean_deg, storeys) > s.table) return "table";
  if (storeys > 1 && baseNeed(s.lean_deg, storeys - 1) > s.card) return "card";
  return null;
}

function tallest(s: Setup): number {
  const most = s.lean_deg <= WIDEST_DEG ? MOST_STOREYS : 1;
  for (let n = 1; n <= most; n++) if (givesAt(s, n)) return n - 1;
  return most;
}

/** Everything the page says of a house. */
export function figures(s: Setup): CardhouseFigures {
  checkSetup(s);
  const n = s.storeys;
  const load = Math.max(...ridgeLoads(n));
  const gives = givesAt(s, n);
  const grip = Math.min(s.table, s.card);
  return {
    needed: needed(s.lean_deg, load),
    upstairs: n > 1 ? baseNeed(s.lean_deg, n - 1) : null,
    holds: gives === null,
    gives,
    bare: needed(s.lean_deg, 0),
    ceiling: slope(s.lean_deg),
    tallest: tallest(s),
    any_height: s.lean_deg <= WIDEST_DEG && slope(s.lean_deg) <= grip,
    any_deg: Math.min(WIDEST_DEG, degrees(Math.atan(grip))),
    cards: (n * (3 * n + 1)) / 2,
    height_cm: n * CARD_CM * Math.cos(radians(s.lean_deg)),
    load,
    press: 1 + load / 2,
    push: (slope(s.lean_deg) * (1 + load)) / 2,
    span: 2 * Math.sin(radians(s.lean_deg)),
  };
}
