/**
 * There are no half seats, in the browser: a port of
 * `backend/staunlabor/domain/experiments/seat_apportionment.py` — three rules that
 * share out seats, who loses one to a larger council, who gets more or less than the
 * share rounded, the states of 1880, the cantons of 2023, and whom a rule favours —
 * held to it by `simulate.test.ts`.
 *
 * Why here: every move of a slider shares out sixty councils anew. Whole numbers
 * throughout, the largest under 10¹¹, which a double holds exactly; only the shares and the
 * means are divided. A change to the model is made in Python first.
 */

export const METHODS = ["remainder", "dhondt", "sainte"] as const;
export type Method = (typeof METHODS)[number];
const LISTS = 4;
export const MOST_VOTES = 1000;
export const MOST_SEATS = 60;

const BIAS_RUNS = 2000;
const BIAS_SEATS = 30;
const BIAS_SEED = 1882;
const BIAS_VOTES = 1_000_000;

const STATES_SEATS = [275, 350] as const;
/** The census of 1880, the 38 states of the time, the largest first. */
const STATES: Record<string, number> = {
  ...{ NY: 5082871, PA: 4282891, OH: 3198062, IL: 3077871, MO: 2168380, IN: 1978301, MA: 1783085, KY: 1648690 },
  ...{ MI: 1636937, IA: 1624615, TX: 1591749, TN: 1542359, GA: 1542180, VA: 1512565, NC: 1399750, WI: 1315497 },
  ...{ AL: 1262505, MS: 1131597, NJ: 1131116, KS: 996096, SC: 995577, LA: 939946, MD: 934943, CA: 864694 },
  ...{ AR: 802525, MN: 780773, ME: 648936, CT: 622700, WV: 618457, NE: 452402, NH: 346991, VT: 332286 },
  ...{ RI: 276531, FL: 269493, CO: 194327, OR: 174768, DE: 146608, NV: 62266 },
};

const CANTONS_SEATS = [100, 300] as const;
/** The permanent resident population at the end of 2020, in the order of the constitution. */
const CANTONS: Record<string, number> = {
  ...{ ZH: 1553423, BE: 1043132, LU: 416347, UR: 36819, SZ: 162157, OW: 38108, NW: 43520, GL: 40851, ZG: 128794 },
  ...{ FR: 325496, SO: 277462, BS: 196735, BL: 290969, SH: 83107, AR: 55309, AI: 16293, SG: 514504, GR: 200096 },
  ...{ AG: 694072, TG: 282909, TI: 350986, VD: 814762, VS: 348503, NE: 175894, GE: 506343, JU: 73709 },
};

/** The seats, each list's, in the order of the votes. */
interface Shared {
  seats: number[];
  /** Whether two stood equal at the last seat, so that lots would be drawn. */
  lots: boolean;
}

/** A council of so many seats: who has how many, who lost one to its last seat, who has
 *  more (1) or less (-1) than the share rounded up or down. */
export interface Size extends Shared {
  losers: number[];
  outside: number[];
}

/** A state or a canton: its population over a seat's, and what it got. */
export interface Place {
  code: string;
  share: number;
  seats: number;
  /** It was under one seat and has one all the same. */
  given: boolean;
  /** Its remainder was large enough for one more. */
  extra: boolean;
}

interface Bias {
  /** Seats beyond the share in the mean, for the largest list, the second, … */
  beyond: number[];
  /** In how many of the elections some list lay outside its share rounded up and down. */
  outside: number;
}

const sum = (all: readonly number[]): number => all.reduce((total, n) => total + n, 0);

// ── the three rules ──────────────────────────────────────────────────────────

function checked(votes: readonly number[], seats: number): number {
  const total = sum(votes);
  if (votes.some((v) => v < 0) || total <= 0) throw new Error("somebody has to vote, and nobody less than not at all");
  if (seats < 1) throw new Error("there is at least one seat");
  return total;
}

/** What each list would get if seats could be cut. */
export function shares(votes: readonly number[], seats: number): number[] {
  const total = checked(votes, seats);
  return votes.map((v) => (v * seats) / total);
}

function byRemainder(votes: readonly number[], seats: number): Shared {
  const total = sum(votes);
  const rest = votes.map((v) => (v * seats) % total);
  const has = votes.map((v, k) => (v * seats - rest[k]) / total);
  // Sorted stably: of two equal the one named first.
  const order = votes.map((_, k) => k).sort((a, b) => rest[b] - rest[a]);
  const left = seats - sum(has);
  for (const k of order.slice(0, left)) has[k]++;
  return { seats: has, lots: left > 0 && rest[order[left - 1]] === rest[order[left]] };
}

function byQuotient(votes: readonly number[], seats: number, divisor: (s: number) => number): Shared {
  const has = votes.map(() => 0);
  let lots = false;
  for (let seat = 0; seat < seats; seat++) {
    let best = 0;
    lots = false;
    for (let k = 1; k < votes.length; k++) {
      // Two quotients compared crosswise, in whole numbers.
      const mine = votes[k] * divisor(has[best]);
      const theirs = votes[best] * divisor(has[k]);
      if (mine > theirs) {
        best = k;
        lots = false;
      } else if (mine === theirs) lots = true;
    }
    has[best]++;
  }
  return { seats: has, lots };
}

export function apportion(method: Method, votes: readonly number[], seats: number): Shared {
  checked(votes, seats);
  if (method === "remainder") return byRemainder(votes, seats);
  return byQuotient(votes, seats, method === "dhondt" ? (s) => s + 1 : (s) => 2 * s + 1);
}

// ── what can go wrong ────────────────────────────────────────────────────────

function outsideOf(votes: readonly number[], seats: number, has: readonly number[]): number[] {
  const total = sum(votes);
  return votes.map((v, k) => {
    const rest = (v * seats) % total;
    const down = (v * seats - rest) / total;
    return has[k] > down + (rest ? 1 : 0) ? 1 : has[k] < down ? -1 : 0;
  });
}

/** Every council from one seat to `MOST_SEATS`. */
export function sizes(method: Method, votes: readonly number[]): Size[] {
  const all: Size[] = [];
  for (let seats = 1; seats <= MOST_SEATS; seats++) {
    const shared = apportion(method, votes, seats);
    const before = all[seats - 2]?.seats;
    const losers = before ? shared.seats.flatMap((n, k) => (n < before[k] ? [k] : [])) : [];
    all.push({ ...shared, losers, outside: outsideOf(votes, seats, shared.seats) });
  }
  return all;
}

// ── two real tables ──────────────────────────────────────────────────────────

/** The largest remainder of `people` per `size`, some with one seat `given` beforehand. */
function places(people: Record<string, number>, given: ReadonlySet<string>, size: number, seats: number): Place[] {
  const rest = Object.entries(people)
    .filter(([code]) => !given.has(code))
    .map(([code, n]) => ({ code, whole: Math.floor(n / size), rest: n % size }));
  const left = seats - given.size - sum(rest.map(({ whole }) => whole));
  const extra = new Set(
    [...rest]
      .sort((a, b) => b.rest - a.rest)
      .slice(0, left)
      .map(({ code }) => code),
  );
  const whole = new Map(rest.map((place) => [place.code, place.whole]));
  return Object.entries(people).map(([code, n]) => ({
    code,
    share: n / size,
    seats: given.has(code) ? 1 : (whole.get(code) ?? 0) + (extra.has(code) ? 1 : 0),
    given: given.has(code),
    extra: extra.has(code),
  }));
}

/** The House of Representatives after the census of 1880, had it so many seats. */
export function states(seats: number): Place[] {
  if (!(seats >= STATES_SEATS[0] && seats <= STATES_SEATS[1]))
    throw new Error(`the House is reckoned for ${STATES_SEATS[0]} to ${STATES_SEATS[1]} seats`);
  const total = sum(Object.values(STATES));
  // In units of a person times `seats`, so that a seat's worth is a whole number.
  const people = Object.fromEntries(Object.entries(STATES).map(([code, n]) => [code, n * seats]));
  const given = new Set(Object.keys(people).filter((code) => people[code] < total));
  return places(people, given, total, seats);
}

/** The National Council of 2023, had it so many seats. */
export function cantons(seats: number): Place[] {
  if (!(seats >= CANTONS_SEATS[0] && seats <= CANTONS_SEATS[1]))
    throw new Error(`the National Council is reckoned for ${CANTONS_SEATS[0]} to ${CANTONS_SEATS[1]} seats`);
  const given = new Set<string>();
  const codes = Object.keys(CANTONS);
  for (;;) {
    const left = codes.filter((code) => !given.has(code));
    // "The next whole number above the result": one more even where it comes out whole.
    const size = Math.floor(sum(left.map((code) => CANTONS[code])) / (seats - given.size)) + 1;
    const small = left.filter((code) => CANTONS[code] < size);
    if (!small.length) return places(CANTONS, given, size, seats);
    small.forEach((code) => given.add(code));
  }
}

// ── whom a rule favours ──────────────────────────────────────────────────────

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Random votes, the most first: a line cut at places drawn blindly, which makes every
 *  split of the votes as likely as any other. */
function election(run: number): number[] {
  const cuts = Array.from({ length: LISTS - 1 }, (_, k) =>
    Math.floor(draw(BIAS_SEED, run * (LISTS - 1) + k) * BIAS_VOTES),
  ).sort((a, b) => a - b);
  const ends = [0, ...cuts, BIAS_VOTES];
  return cuts
    .concat(BIAS_VOTES)
    .map((cut, k) => cut - ends[k])
    .sort((a, b) => b - a);
}

/** What a rule gives beyond the share, over `BIAS_RUNS` random elections. */
export function bias(method: Method): Bias {
  const beyond = Array.from({ length: LISTS }, () => 0);
  let broken = 0;
  for (let run = 0; run < BIAS_RUNS; run++) {
    const votes = election(run);
    const has = apportion(method, votes, BIAS_SEATS).seats;
    has.forEach((n, k) => (beyond[k] += n * BIAS_VOTES - votes[k] * BIAS_SEATS));
    if (outsideOf(votes, BIAS_SEATS, has).some((way) => way !== 0)) broken++;
  }
  return { beyond: beyond.map((b) => b / (BIAS_RUNS * BIAS_VOTES)), outside: broken };
}
