/**
 * The holes one does not see, in the browser: planes hit anywhere, those that come back, Wald's way back from their
 * holes to the chance that a hit downs a plane, and the means.
 *
 * A port of `backend/staunlabor/domain/experiments/survivorship_bias.py`, held to it by `simulate.test.ts`; the model,
 * its sources and what it leaves out stand there.
 */

type Box = readonly [number, number, number, number];

export type Part = "engines" | "fuselage" | "fuel" | "rest";
export type Armour = "none" | Part;

/** The plane from above, nose up, as boxes (x from its axis, y from the nose, width, height; feet). */
export const BOXES: Readonly<Record<Part, readonly Box[]>> = {
  engines: [
    [-7.75, 3, 2.5, 7],
    [5.25, 3, 2.5, 7],
  ],
  fuselage: [[-1.25, 0, 2.5, 18]],
  fuel: [
    [-5.25, 6, 4, 2.5],
    [1.25, 6, 4, 2.5],
  ],
  rest: [
    [-11.95, 6, 4.2, 2.5],
    [7.75, 6, 4.2, 2.5],
    [-3.5, 15.5, 2.25, 2],
    [1.25, 15.5, 2.25, 2],
  ],
};
export const PARTS: readonly Part[] = ["engines", "fuselage", "fuel", "rest"];
export const SQFT_M2 = 0.3048 ** 2;

/** Wald's numerical example: the planes sent, those returned with 0 to 4 hits, the holes on each part. */
export const WALD_SENT = 400;
export const WALD_BY_HITS: readonly number[] = [240, 68, 29, 12, 10];
export const WALD_SEEN: readonly number[] = [39, 78, 31, 54];

/** An armoured part's hits down a plane half as often (assumed). */
export const ARMOUR = 0.5;
export const PLANES = [20, 1000] as const;
export const HITS = [0.1, 3] as const;
export const SEED = 2;
const MASK = 0xffffffff;

/** How many planes, their mean number of hits, the chance that a hit on a part downs the plane, the armoured part. */
export interface Fleet extends Record<Part, number> {
  planes: number;
  hits: number;
  armour: Armour;
}

export interface Hit {
  part: number;
  /** Where on the plane, feet. */
  x: number;
  y: number;
  downs: boolean;
}

export interface Tally {
  sent: number;
  back: number;
  /** The planes that came back with 0, 1, 2 … hits. */
  by_hits: number[];
  /** Holes on each part: on the planes that came back, and on those that did not. */
  seen: number[];
  unseen: number[];
}

export interface Reckoned {
  /** The chance that a hit downs the plane, anywhere and on each part. */
  down: number;
  parts: number[];
}

export interface PlaneholesFigures {
  down: number;
  back: number;
  saved: number;
  seen: number[];
  seen_m2: number[];
  all_m2: number;
}

const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;
const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

function check(fleet: Fleet): void {
  if (!Number.isInteger(fleet.planes)) throw new Error("a fleet is a whole number of planes");
  if (!within(fleet.planes, PLANES)) throw new Error(`a fleet is ${PLANES[0]} to ${PLANES[1]} planes`);
  if (!within(fleet.hits, HITS)) throw new Error(`a plane gets ${HITS[0]} to ${HITS[1]} hits on average`);
  if (!PARTS.every((part) => within(fleet[part], [0, 1]))) throw new Error("a chance is between 0 and 1");
  if (fleet.armour !== "none" && !PARTS.includes(fleet.armour)) throw new Error("the armour goes on one of the parts");
}

/** The parts' areas, square feet. */
export function areas(): number[] {
  return PARTS.map((part) => sum(BOXES[part].map(([, , w, h]) => w * h)));
}

function shares(): number[] {
  const all = areas();
  return all.map((area) => area / sum(all));
}

const downsOf = (fleet: Fleet) => PARTS.map((part) => fleet[part] * (part === fleet.armour ? ARMOUR : 1));

/** Mulberry32 from `seed`: a function that gives the next draw in [0, 1). */
function mulberry(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PLACES = PARTS.flatMap((part, index) => BOXES[part].map((box) => ({ part: index, box })));
const AREA = sum(areas());

/** A point anywhere on the plane: its part and where. */
function placeOf(draw: () => number) {
  let left = draw() * AREA;
  let at = 0;
  while (at < PLACES.length - 1 && left >= PLACES[at].box[2] * PLACES[at].box[3]) {
    left -= PLACES[at].box[2] * PLACES[at].box[3];
    at += 1;
  }
  const { part, box } = PLACES[at];
  const [x, y, w, h] = box;
  const across = x + w * draw();
  return { part, x: across, y: y + h * draw() };
}

/** Every plane's hits, drawn from `seed`. */
export function fly(fleet: Fleet, seed: number = SEED): Hit[][] {
  check(fleet);
  if (!Number.isInteger(seed) || !within(seed, [0, MASK])) {
    throw new Error("a seed is a whole number from 0 to 2³² − 1");
  }
  const draw = mulberry(seed);
  const downs = downsOf(fleet);
  const none = Math.exp(-fleet.hits);
  return Array.from({ length: fleet.planes }, () => {
    const hits: Hit[] = [];
    let product = draw();
    while (product > none) {
      const place = placeOf(draw);
      hits.push({ ...place, downs: draw() < downs[place.part] });
      product *= draw();
    }
    return hits;
  });
}

/** What a list of planes comes to: who is back, and where the holes are. */
export function tally(planes: readonly (readonly Hit[])[]): Tally {
  const by_hits = [0];
  const seen = PARTS.map(() => 0);
  const unseen = PARTS.map(() => 0);
  for (const hits of planes) {
    const lost = hits.some((hit) => hit.downs);
    for (const { part } of hits) (lost ? unseen : seen)[part] += 1;
    if (lost) continue;
    while (by_hits.length <= hits.length) by_hits.push(0);
    by_hits[hits.length] += 1;
  }
  return { sent: planes.length, back: sum(by_hits), by_hits, seen, unseen };
}

/** Wald's way back from the returned planes; `null` where none of them has a hole. */
export function reckon(sent: number, byHits: readonly number[], seen: readonly number[]): Reckoned | null {
  const back = sum(byHits);
  const holes = sum(seen);
  if (back > sent || holes !== sum(byHits.map((n, j) => j * n))) {
    throw new Error("no more planes come back than were sent, and their hits are the holes on them");
  }
  if (holes === 0) return null;
  if (back === sent) return { down: 0, parts: seen.map(() => 0) };
  let [low, high] = [0, 1];
  for (let k = 0; k < 60; k += 1) {
    const middle = (low + high) / 2;
    const hit = sum(byHits.map((n, j) => (j > 0 ? n / middle ** j : 0)));
    if (hit > sent - byHits[0]) low = middle;
    else high = middle;
  }
  const q = (low + high) / 2;
  const gammas = shares();
  return { down: 1 - q, parts: seen.map((n, i) => 1 - (q * n) / holes / gammas[i]) };
}

/** The means over very many such fleets. */
export function figures(fleet: Fleet): PlaneholesFigures {
  check(fleet);
  const gammas = shares();
  const downs = downsOf(fleet);
  const backWith = (chances: number[]) =>
    fleet.planes * Math.exp(-fleet.hits * sum(chances.map((p, i) => p * gammas[i])));
  const back = backWith(downs);
  const seen = downs.map((p, i) => back * fleet.hits * gammas[i] * (1 - p));
  const each = areas();
  return {
    down: sum(downs.map((p, i) => p * gammas[i])),
    back,
    saved: back - backWith(downsOf({ ...fleet, armour: "none" })),
    seen,
    seen_m2: seen.map((n, i) => n / (each[i] * SQFT_M2)),
    all_m2: (fleet.planes * fleet.hits) / (AREA * SQFT_M2),
  };
}
