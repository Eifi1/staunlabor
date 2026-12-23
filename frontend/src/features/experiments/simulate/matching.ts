/**
 * Who goes with whom, in the browser: a port of
 * `backend/staunlabor/domain/experiments/stable_matching.py` — the lists drawn
 * by chance, who would rather have each other, all stable placings, the round
 * of asking and putting off, and many of them — held to it by
 * `simulate.test.ts`.
 *
 * Why here: every tap places anew and looks through all 720 placings. Whole
 * numbers but for the means. A change to the model is made in Python first.
 */

export const LEAST = 2;
export const MOST = 6;
const MOST_SEED = 2 ** 32 - 1;
export const NOBODY = -1;
export const SIDES = ["apprentices", "firms"] as const;
export type Side = (typeof SIDES)[number];

export const CROWDS = [5, 10, 20, 50, 100] as const;
const CROWD_RUNS = 60;
const CROWD_SEED = 1962;

/** Everyone's list of the other side, best first, counted from 0. */
type Lists = readonly (readonly number[])[];
export type Wishes = Record<Side, Lists>;
/** Each apprentice's firm, or `NOBODY`. */
export type Placing = readonly number[];

/** After `rounds` rounds: whom everyone asked keeps, and how often each asker was refused. */
export interface Asking {
  kept: readonly number[];
  refused: readonly number[];
  rounds: number;
  asked: number;
}

const lists = (text: string): Lists => text.split(" ").map((row) => [...row].map((name) => Number(name) - 1));
const wishes = (apprentices: string, firms: string): Wishes => ({
  apprentices: lists(apprentices),
  firms: lists(firms),
});

/** The checks' lists, from the engine's sources. */
export const EXAMPLES: Readonly<Record<string, Wishes>> = {
  three: wishes("123 231 312", "231 312 123"),
  four: wishes("1234 1432 2134 4231", "4312 2413 4123 3214"),
  ten: wishes("1234 1234 2314 3124", "3412 4123 1234 4312"),
  slowest: wishes("12345 23415 34125 41235 12345", "23451 34512 45123 51234 12345"),
  doctors: wishes("123 123 132", "123 132 123"),
};

// ── lists drawn by chance ────────────────────────────────────────────────────

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Both sides' lists, each order as likely as any other (Fisher and Yates). */
function shuffled(n: number, seed: number): Wishes {
  let index = 0;
  const all = Array.from({ length: 2 * n }, () => {
    const list = Array.from({ length: n }, (_, k) => k);
    for (let last = n - 1; last > 0; last--) {
      const other = Math.floor(draw(seed, index++) * (last + 1));
      [list[last], list[other]] = [list[other], list[last]];
    }
    return list;
  });
  return { apprentices: all.slice(0, n), firms: all.slice(n) };
}

export function drawn(n: number, seed: number): Wishes {
  if (!(Number.isInteger(n) && n >= LEAST && n <= MOST))
    throw new RangeError(`there are ${LEAST} to ${MOST} apprentices and as many firms`);
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= MOST_SEED))
    throw new RangeError("the seed is a whole number of 32 bits");
  return shuffled(n, seed);
}

// ── who would rather have whom ───────────────────────────────────────────────

/** The apprentices and firms, both placed, who would rather have each other. */
export function rather({ apprentices, firms }: Wishes, placing: Placing): [number, number][] {
  const placed = placing.filter((firm) => firm !== NOBODY);
  if (placing.length !== firms.length || new Set(placed).size !== placed.length || placed.some((firm) => !firms[firm]))
    throw new RangeError("a placing gives each apprentice a firm of their own or none");
  return placing.flatMap((firm, apprentice) => {
    if (firm === NOBODY) return [];
    const mine = apprentices[apprentice];
    return mine
      .slice(0, mine.indexOf(firm))
      .filter((better) => {
        const holder = placing.indexOf(better);
        return holder >= 0 && firms[better].indexOf(apprentice) < firms[better].indexOf(holder);
      })
      .map((better): [number, number] => [apprentice, better]);
  });
}

/** Every way to place `n`, in the order of the numbers they make. */
export function placings(n: number): Placing[] {
  const all: Placing[] = [];
  const on = (begun: Placing) => {
    if (begun.length === n) all.push(begun);
    else for (let firm = 0; firm < n; firm++) if (!begun.includes(firm)) on([...begun, firm]);
  };
  on([]);
  return all;
}

/** Every stable placing, found among all `n!`. */
export const stable = (all: Wishes): Placing[] =>
  placings(all.firms.length).filter((placing) => rather(all, placing).length === 0);

/** On which place of the own list the partner stands, counted from 1, 0 without one. */
export function places({ apprentices, firms }: Wishes, placing: Placing): Record<Side, number[]> {
  return {
    apprentices: placing.map((firm, a) => (firm === NOBODY ? 0 : apprentices[a].indexOf(firm) + 1)),
    firms: firms.map((list, firm) => {
      const apprentice = placing.indexOf(firm);
      return apprentice < 0 ? 0 : list.indexOf(apprentice) + 1;
    }),
  };
}

// ── the round of asking ──────────────────────────────────────────────────────

export const otherSide = (side: Side): Side => (side === "apprentices" ? "firms" : "apprentices");

export const begin = (n: number): Asking => ({
  kept: Array.from({ length: n }, () => NOBODY),
  refused: Array.from({ length: n }, () => 0),
  rounds: 0,
  asked: 0,
});

/** Who asks whom in the next round; nobody once everyone is kept. */
export const asks = (all: Wishes, side: Side, { kept, refused }: Asking): [number, number][] =>
  all[side].flatMap((list, asker): [number, number][] => (kept.includes(asker) ? [] : [[asker, list[refused[asker]]]]));

/** One round on: each one asked keeps the best and refuses the rest. */
export function answered(all: Wishes, side: Side, asking: Asking): Asking {
  const now = asks(all, side, asking);
  if (!now.length) return asking;
  const kept = [...asking.kept];
  const refused = [...asking.refused];
  for (const [asker, asked] of now) {
    const theirs = all[otherSide(side)][asked];
    const other = kept[asked];
    const better = other === NOBODY || theirs.indexOf(asker) < theirs.indexOf(other);
    if (other !== NOBODY) refused[better ? other : asker]++;
    if (better) kept[asked] = asker;
  }
  return { kept, refused, rounds: asking.rounds + 1, asked: asking.asked + now.length };
}

export function toTheEnd(all: Wishes, side: Side): Asking {
  let asking = begin(all.firms.length);
  while (asks(all, side, asking).length) asking = answered(all, side, asking);
  return asking;
}

/** Each apprentice's firm as the round has it, whoever asks. */
export const placingOf = (side: Side, { kept }: Asking): Placing =>
  side === "firms" ? kept : kept.map((_, apprentice) => kept.indexOf(apprentice));

// ── many of them ─────────────────────────────────────────────────────────────

/** The mean places of one run in which one after the other asks, the asker's first. */
function loneRuns(askers: Lists, asked: Lists): [number, number] {
  const n = askers.length;
  const rank = asked.map((list) => {
    const place: number[] = [];
    list.forEach((asker, k) => (place[asker] = k));
    return place;
  });
  const { kept, refused } = { kept: new Array<number>(n).fill(NOBODY), refused: new Array<number>(n).fill(0) };
  for (let first = 0; first < n; first++) {
    let asker = first;
    while (asker !== NOBODY) {
      const one = askers[asker][refused[asker]];
      const other = kept[one];
      if (other === NOBODY || rank[one][asker] < rank[one][other]) {
        kept[one] = asker;
        asker = other;
      }
      if (asker !== NOBODY) refused[asker]++;
    }
  }
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
  return [sum(refused) / n + 1, sum(kept.map((asker, one) => rank[one][asker])) / n + 1];
}

/** With `n` on each side and lists drawn by chance, on average over the drawings: on which
 *  place of the own list askers find their partner, and on which those asked. */
export function crowd(n: number): [askers: number, asked: number] {
  let [askers, asked] = [0, 0];
  for (let run = 0; run < CROWD_RUNS; run++) {
    const all = shuffled(n, CROWD_SEED + run);
    const [mine, theirs] = loneRuns(all.apprentices, all.firms);
    askers += mine;
    asked += theirs;
  }
  return [askers / CROWD_RUNS, asked / CROWD_RUNS];
}
