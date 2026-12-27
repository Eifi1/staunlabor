/**
 * One false among twelve, in the browser: a port of `backend/staunlabor/domain/experiments/twelve_coins.py`: what is known of
 * every coin, what a weighing would tell, how many weighings are surely enough, and the best one. Held to the engine by
 * `simulate.test.ts`.
 *
 * Why here: the page shows what an answer would leave with every coin laid on a pan. Whole numbers and one logarithm, no
 * time loop. A change to the model is made in Python first.
 */

export const COINS: readonly [number, number] = [3, 13];
/** False either way, false and light, false and heavy, good. */
export const MARKS = "?-+=";
export const ANSWERS = ["left", "right", "level"] as const;
export type Answer = (typeof ANSWERS)[number];

/** Coins by their marks, in the order of `MARKS`; and those on the left and on the right pan. */
type Counts = readonly [number, number, number, number];
type Pans = readonly [Counts, Counts];

/** The engine's `Setup`: coins, a good one beside them, the false one's number and kind, whether the balance dodges. */
export interface Setup {
  coins: number;
  spare: boolean;
  odd: number;
  heavy: boolean;
  dodges: boolean;
}

/** The engine's `Weighing`: cases left and marks after each answer (left down, right down, level), bits, weighings in all. */
export interface Weighing {
  heaps: number[];
  after: string[];
  bits: number;
  total: number;
}

/** The engine's `First`. */
export interface First {
  placed: number;
  heaps: number[];
  bits: number;
  total: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ coins, odd }: Setup): void {
  if (!(Number.isInteger(coins) && COINS[0] <= coins && coins <= COINS[1])) {
    throw new Error("the coins are a whole number, 3 to 13");
  }
  if (!(Number.isInteger(odd) && 1 <= odd && odd <= coins)) throw new Error("the false coin is one of the coins");
}

/** What is known before the first weighing: nothing of any coin; the good one is the last. */
export function startMarks(setup: Setup): string {
  checkSetup(setup);
  return "?".repeat(setup.coins) + (setup.spare ? "=" : "");
}

function countsOf(marks: string): Counts {
  if (marks.length < COINS[0] || marks.length > COINS[1] + 1 || [...marks].some((mark) => !MARKS.includes(mark))) {
    throw new Error("the marks are ?, -, + or =, one for each of 3 to 14 coins");
  }
  if (marks.includes("?") && (marks.includes("-") || marks.includes("+"))) {
    throw new Error("no weighing leaves coins of both kinds, unknown and half known");
  }
  const count = (mark: string) => [...marks].filter((one) => one === mark).length;
  return [count("?"), count("-"), count("+"), count("=")];
}

const cases = ([unknown, light, heavy]: Counts) => 2 * unknown + light + heavy;

/** In how many ways a coin may still be the false one. */
export const casesLeft = (marks: string) => cases(countsOf(marks));

/** What each answer leaves, as counts: the left pan down, the right one down, level. */
function split(all: Counts, [l, r]: Pans): Counts[] {
  const total = all[0] + all[1] + all[2] + all[3];
  const heap = (u: number, light: number, heavy: number): Counts => [u, light, heavy, total - u - light - heavy];
  return [
    heap(0, r[0] + r[1], l[0] + l[2]),
    heap(0, l[0] + l[1], r[0] + r[2]),
    heap(all[0] - l[0] - r[0], all[1] - l[1] - r[1], all[2] - l[2] - r[2]),
  ];
}

/** Every way to take some of the suspects, as counts. */
function takes([unknown, light, heavy]: Counts): [number, number, number][] {
  const found: [number, number, number][] = [];
  for (let u = 0; u <= unknown; u += 1) {
    for (let l = 0; l <= light; l += 1) {
      for (let h = 0; h <= heavy; h += 1) found.push([u, l, h]);
    }
  }
  return found;
}

/** Every weighing by its counts: the suspects on both pans, good coins only to make the shorter side up. */
function choices(all: Counts): Pans[] {
  const found: Pans[] = [];
  for (const [lu, ll, lh] of takes(all)) {
    if (lu + ll + lh === 0) continue;
    for (const [ru, rl, rh] of takes([all[0] - lu, all[1] - ll, all[2] - lh, 0])) {
      const short = lu + ll + lh - ru - rl - rh;
      // The mirror image tells the same: the left pan never has fewer suspects.
      if (short >= 0 && short <= all[3]) {
        found.push([
          [lu, ll, lh, 0],
          [ru, rl, rh, short],
        ]);
      }
    }
  }
  return found;
}

const known = new Map<string, number>();

function fewestOf(all: Counts): number {
  const whole = cases(all);
  if (whole <= 1) return 0;
  const key = all.join(" ");
  const before = known.get(key);
  if (before !== undefined) return before;
  // No weighing can do better than leave the largest of three equal heaps: found, the search ends.
  const floor = Math.ceil(Math.log(whole) / Math.log(3) - 1e-9);
  let least = whole;
  for (const pans of choices(all)) {
    const after = split(all, pans);
    if (Math.max(...after.map(cases)) >= whole) continue;
    least = Math.min(least, 1 + Math.max(...after.map(fewestOf)));
    if (least === floor) break;
  }
  known.set(key, least);
  return least;
}

/** How many weighings are surely enough from here, for the coin and which way it is wrong. */
export const fewest = (marks: string) => fewestOf(countsOf(marks));

function bitsOf(heaps: number[]): number {
  const whole = heaps.reduce((sum, n) => sum + n, 0);
  return heaps.reduce((sum, n) => (n ? sum + (n / whole) * Math.log2(whole / n) : sum), 0);
}

/** What a weighing would tell; `left` and `right` are the places of the coins on the pans, from 0. */
export function weighing(marks: string, left: readonly number[], right: readonly number[]): Weighing {
  countsOf(marks);
  const placed = [...left, ...right];
  if (!left.length || left.length !== right.length) {
    throw new Error("as many coins on one pan as on the other, one at least");
  }
  if (new Set(placed).size !== placed.length || !placed.every((place) => place in [...marks])) {
    throw new Error("every coin lies in one place");
  }
  const keep = (lightOn: readonly number[], heavyOn: readonly number[]) =>
    [...marks]
      .map((mark, place) => {
        const light = lightOn.includes(place) && "?-".includes(mark);
        const heavy = heavyOn.includes(place) && "?+".includes(mark);
        if (light && heavy) return "?";
        if (light) return "-";
        return heavy ? "+" : "=";
      })
      .join("");
  const off = [...marks].map((_, place) => place).filter((place) => !placed.includes(place));
  const after = [keep(right, left), keep(left, right), keep(off, off)];
  const heaps = after.map(casesLeft);
  return { heaps, after, bits: bitsOf(heaps), total: 1 + Math.max(...after.map(fewest)) };
}

/** The weighing that is surely done soonest; of several the one that tells most, then the one with the fewest coins. */
export function best(marks: string): [number[], number[]] {
  const coins = countsOf(marks);
  const whole = cases(coins);
  if (whole < 2) throw new Error("the false coin is found");
  const worth = (pans: Pans): [number, number, number] => {
    const after = split(coins, pans);
    const heaps = after.map(cases);
    // A weighing whose answer is known beforehand tells nothing.
    const total = Math.max(...heaps) < whole ? 1 + Math.max(...after.map(fewestOf)) : whole + 1;
    return [total, -Math.round(bitsOf(heaps) * 1e9), pans[0][0] + pans[0][1] + pans[0][2]];
  };
  const [first, ...others] = choices(coins).map((pans) => ({ pans, worth: worth(pans) }));
  const chosen = others.reduce((held, next) => {
    const at = held.worth.findIndex((value, i) => value !== next.worth[i]);
    return at >= 0 && next.worth[at] < held.worth[at] ? next : held;
  }, first);
  const places = [...MARKS].map((mark) => [...marks].flatMap((one, place) => (one === mark ? [place] : [])));
  const [left, right] = chosen.pans.map((pan) =>
    pan.flatMap((count, kind) => places[kind].splice(0, count)).sort((a, b) => a - b),
  );
  return [left, right];
}

/** What the balance says, by the false coin or, if it dodges, whatever leaves the most to do. */
export function answer(setup: Setup, marks: string, left: readonly number[], right: readonly number[]): Answer {
  checkSetup(setup);
  if (setup.dodges) {
    const { after, heaps } = weighing(marks, left, right);
    // Weighings first, then cases, of which there are never a hundred.
    const rank = after.map((one, i) => 100 * fewest(one) + heaps[i]);
    return ANSWERS[rank.indexOf(Math.max(...rank))];
  }
  if (left.includes(setup.odd - 1)) return setup.heavy ? "left" : "right";
  if (right.includes(setup.odd - 1)) return setup.heavy ? "right" : "left";
  return "level";
}

/** Every first weighing: two coins on the pans, four, … and with a good coin the odd numbers too. */
export function firstWeighings(setup: Setup): First[] {
  const marks = startMarks(setup);
  const step = setup.spare ? 1 : 2;
  const found: First[] = [];
  for (let placed = step; placed <= setup.coins; placed += step) {
    const half = Math.ceil(placed / 2);
    const places = Array.from({ length: placed }, (_, place) => place);
    // With an odd number the good coin, the last, makes the right pan up.
    const right = [...places.slice(half), ...(placed % 2 ? [setup.coins] : [])];
    const { heaps, bits, total } = weighing(marks, places.slice(0, half), right);
    found.push({ placed, heaps, bits, total });
  }
  return found;
}
