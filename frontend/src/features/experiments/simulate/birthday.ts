/**
 * The birthday paradox, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/birthday.py` — the days' weights (even,
 * or the births in the United States from 2000 to 2014), the exact chance of a
 * match built day by day, the fewest people for even odds, the people at the
 * first match on average, the seeded generator (Mulberry32, any draw at once)
 * and the rooms it fills — held to it by `simulate.test.ts`.
 *
 * Why here: a press lets one person in, or a thousand rooms fill at once, and
 * the chances follow every choice. The generator works on 32-bit integers
 * (`Math.imul`, `>>>`), so a seed gives the same birthdays here as in the
 * engine, bit for bit. There is no route; a change is made in Python first.
 * Not ported: the exhibit's first room (its seed, what counts, the births),
 * which comes with the defaults the page fetches.
 */

/** What counts as a match: two on one day, three, or one on your own. */
export type Variant = "pair" | "triple" | "you";
/** How birthdays fall: every day alike, or as in the United States. */
export type Births = "even" | "real";

export const VARIANTS: readonly Variant[] = ["pair", "triple", "you"];
export const BIRTHS: readonly Births[] = ["even", "real"];
/** The calendar's days, 1 January first, the 29th of February at `LEAP_DAY`. */
export const MONTH_DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export const CALENDAR_DAYS = 366;
export const LEAP_DAY = 59;
export const MOST_PEOPLE = 2000;
export const ROOMS_A_PRESS = 1000;
export const MOST_ROOMS = 10_000;
export const EVEN = 0.5;

/** The births in the United States from 2000 to 2014 on each day of the
 *  calendar, 1 January first: the Social Security Administration's counts as
 *  FiveThirtyEight published them (CC BY 4.0). */
export const US_BIRTHS = [
  116_030, 144_083, 170_115, 171_663, 166_682, 164_167, 167_622, 163_078, 163_838, 171_353, 170_299, 165_975, 159_289,
  168_390, 161_300, 163_044, 169_280, 168_555, 161_843, 162_332, 164_719, 162_851, 167_275, 171_684, 169_222, 164_093,
  162_595, 165_496, 161_292, 165_439, 168_984, 169_444, 166_066, 163_254, 166_661, 163_391, 166_125, 173_627, 170_915,
  164_291, 165_466, 168_381, 166_773, 162_957, 179_978, 172_798, 165_174, 163_089, 167_037, 162_690, 167_262, 170_500,
  171_365, 164_932, 163_266, 167_594, 163_313, 166_548, 170_927, 41_869, 171_698, 164_841, 166_872, 164_685, 167_257,
  167_603, 171_634, 169_037, 164_696, 164_649, 163_429, 168_054, 163_494, 172_129, 169_076, 164_018, 167_609, 164_085,
  166_721, 169_955, 173_095, 168_874, 164_082, 164_130, 164_548, 165_840, 167_368, 171_550, 166_675, 163_623, 161_634,
  154_737, 168_693, 168_316, 174_347, 168_654, 162_287, 163_074, 163_080, 165_299, 166_771, 171_436, 168_896, 157_511,
  163_144, 163_083, 166_774, 167_526, 170_365, 167_745, 163_566, 162_374, 162_558, 165_528, 166_650, 170_685, 167_615,
  162_582, 162_544, 160_991, 163_919, 169_438, 171_861, 168_072, 162_243, 166_073, 163_325, 166_789, 168_607, 170_670,
  170_894, 164_192, 165_193, 159_795, 169_045, 171_529, 174_965, 171_265, 165_771, 165_141, 167_876, 172_074, 173_607,
  178_891, 174_916, 166_475, 154_955, 159_894, 161_719, 165_097, 169_548, 165_525, 171_348, 171_526, 168_576, 171_559,
  171_822, 173_566, 172_165, 168_962, 167_096, 168_219, 170_388, 172_764, 171_122, 174_340, 169_104, 169_648, 169_293,
  173_961, 171_835, 177_985, 174_078, 169_511, 169_315, 169_441, 174_558, 175_103, 179_952, 178_489, 173_792, 173_842,
  177_820, 180_817, 175_346, 132_229, 161_091, 176_278, 183_246, 179_420, 180_238, 180_936, 183_410, 178_705, 170_080,
  175_676, 176_148, 179_766, 180_276, 182_886, 177_966, 174_276, 175_720, 174_622, 178_421, 178_750, 181_972, 178_278,
  174_187, 174_153, 173_548, 176_980, 177_177, 183_254, 178_928, 173_219, 174_071, 174_444, 177_008, 178_909, 186_328,
  181_514, 175_301, 175_218, 176_153, 175_084, 180_133, 185_391, 182_187, 176_471, 176_013, 174_576, 180_359, 179_467,
  183_835, 180_161, 174_864, 174_832, 174_655, 179_733, 183_202, 185_073, 182_411, 177_376, 163_979, 165_886, 167_330,
  172_536, 178_833, 175_863, 176_509, 181_846, 184_662, 186_668, 175_491, 191_024, 183_131, 182_875, 182_974, 181_365,
  185_792, 186_387, 190_435, 188_123, 181_071, 179_829, 180_319, 182_777, 183_073, 186_322, 182_576, 175_661, 173_932,
  172_323, 179_334, 178_548, 181_481, 177_327, 172_521, 170_513, 169_674, 172_969, 171_801, 180_271, 174_393, 169_006,
  162_310, 167_291, 172_428, 171_885, 176_021, 172_822, 166_444, 166_994, 166_381, 171_230, 170_999, 175_840, 173_330,
  167_233, 167_019, 167_608, 168_606, 166_644, 153_942, 176_290, 170_473, 168_772, 167_638, 171_722, 171_454, 175_619,
  172_970, 167_177, 167_194, 168_687, 170_386, 166_498, 175_402, 174_530, 169_573, 168_713, 168_878, 173_247, 177_926,
  180_074, 160_582, 148_131, 150_369, 149_677, 155_791, 150_190, 157_291, 167_069, 166_427, 170_255, 168_725, 171_088,
  169_826, 173_695, 169_540, 164_548, 164_440, 163_318, 168_432, 168_774, 179_554, 168_793, 167_888, 168_638, 170_252,
  176_237, 180_913, 186_685, 186_593, 179_645, 172_148, 155_501, 120_516, 96_568, 148_113, 182_839, 182_888, 181_021,
  178_769, 158_230,
];

const MASK = 0xffffffff;
const MATCH: Record<Variant, number> = { pair: 2, triple: 3, you: 2 };

/** The engine's `Match`: the people (others, for yours) when it comes, its day, who was born that day before. */
export interface Match {
  people: number;
  day: number;
  earlier: number[];
}

function variantOk(variant: string): void {
  if (!(VARIANTS as readonly string[]).includes(variant)) throw new Error(`a match is one of ${VARIANTS.join(", ")}`);
}

function birthsOk(births: string): void {
  if (!(BIRTHS as readonly string[]).includes(births)) throw new Error(`births are ${BIRTHS.join(" or ")}`);
}

function wholeIn(value: number, most: number, words: string): void {
  if (!Number.isInteger(value) || value < 0 || value > most) throw new Error(words);
}

function seedOk(seed: number): void {
  wholeIn(seed, MASK, "a seed is a whole number from 0 to 2³² − 1");
}

/** Each calendar day's weight: 1 for every day but the 29th of February with even days, the births with real ones. */
export function weights(births: Births): number[] {
  birthsOk(births);
  if (births === "real") return US_BIRTHS;
  return Array.from({ length: CALENDAR_DAYS }, (_, day) => (day === LEAP_DAY ? 0 : 1));
}

const SHARES = new Map<Births, number[]>();

/** Each day's chance to be a birthday, its weight over the sum. */
function sharesOf(births: Births): number[] {
  const kept = SHARES.get(births);
  if (kept) return kept;
  const w = weights(births);
  let total = 0;
  for (const x of w) total += x;
  const out = w.map((x) => x / total);
  SHARES.set(births, out);
  return out;
}

/** `Q_k` for `k` = 0 to `people`: the chance that `k` people put at most `most` on any day, built day by day. */
function without(births: Births, most: number, people: number): number[] {
  const q = [1, ...new Array<number>(people).fill(0)];
  let held = 0;
  for (const p of sharesOf(births)) {
    if (p === 0) continue;
    held = Math.min(people, held + most);
    for (let k = held; k > 0; k--) {
      let term = 1;
      let add = 0;
      for (let j = 1; j <= Math.min(most, k); j++) {
        term = ((term * (k - j + 1)) / j) * p;
        add += term * q[k - j];
      }
      q[k] += add;
    }
  }
  return q;
}

/** The chance that none of `n` others shares your birthday, `n` = 0 to `people`: `Σ_d p_d·(1 − p_d)^n`. */
function missed(births: Births, people: number): number[] {
  const shares = sharesOf(births).filter((p) => p > 0);
  const out: number[] = [];
  for (let n = 0; n <= people; n++) {
    let total = 0;
    for (const p of shares) total += p * (1 - p) ** n;
    out.push(total);
  }
  return out;
}

/** The chance of no match among 0 to `people`; fewer people than a match needs have none for certain: 1 exactly. */
function noMatch(variant: Variant, births: Births, people: number): number[] {
  const certain = variant === "you" ? 0 : MATCH[variant] - 1;
  const q = variant === "you" ? missed(births, people) : without(births, certain, people);
  for (let k = 0; k <= Math.min(certain, people); k++) q[k] = 1;
  return q;
}

/** The chance of a match among 0 to `people` people (others, with yours). */
export function chances(variant: Variant, births: Births, people: number): number[] {
  variantOk(variant);
  birthsOk(births);
  wholeIn(people, MOST_PEOPLE, `a room holds 0 to ${MOST_PEOPLE} people`);
  return noMatch(variant, births, people).map((q) => 1 - q);
}

/** The fewest people (others, for yours) whose chance of a match is above one half. */
export function evenOdds(variant: Variant, births: Births): number {
  let reach = 32;
  for (;;) {
    const found = chances(variant, births, reach).findIndex((c) => c > EVEN);
    if (found >= 0) return found;
    if (reach === MOST_PEOPLE) throw new Error("no even odds within the room");
    reach = Math.min(MOST_PEOPLE, 2 * reach);
  }
}

/** The people in the room when the first match comes, on average: `Σ_{n≥0} Q_n`. */
export function meanFirst(variant: Variant, births: Births): number {
  variantOk(variant);
  birthsOk(births);
  const days = sharesOf(births).filter((p) => p > 0).length;
  if (variant === "you") return days;
  let total = 0;
  for (const q of noMatch(variant, births, (MATCH[variant] - 1) * days)) total += q;
  return total;
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1): its state is the seed plus `index + 1` steps. */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const RUNNING = new Map<Births, number[]>();

/** The weights added up day by day. */
function runningOf(births: Births): number[] {
  const kept = RUNNING.get(births);
  if (kept) return kept;
  let total = 0;
  const out = weights(births).map((w) => (total += w));
  RUNNING.set(births, out);
  return out;
}

/** The first day whose running sum passes the draw's whole number `⌊u·W⌋` (Python's `bisect_right`). */
function dayOf(births: Births, u: number): number {
  const running = runningOf(births);
  const x = Math.floor(u * running[running.length - 1]);
  let lo = 0;
  let hi = running.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (x < running[mid]) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

/** The first `count` birthdays of the room from `seed`, each a day of the calendar from 0 (1 January). */
export function birthdays(births: Births, seed: number, count: number): number[] {
  birthsOk(births);
  seedOk(seed);
  wholeIn(count, MOST_PEOPLE + 1, `0 to ${MOST_PEOPLE + 1} birthdays`);
  return Array.from({ length: count }, (_, i) => dayOf(births, draw(seed, i)));
}

/** The first match of the room from `seed`, or none among `MOST_PEOPLE` people (others, for yours). */
export function firstMatch(variant: Variant, births: Births, seed: number): Match | null {
  variantOk(variant);
  birthsOk(births);
  seedOk(seed);
  if (variant === "you") {
    const yours = dayOf(births, draw(seed, 0));
    for (let i = 1; i <= MOST_PEOPLE; i++) {
      if (dayOf(births, draw(seed, i)) === yours) return { people: i, day: yours, earlier: [0] };
    }
    return null;
  }
  const need = MATCH[variant];
  const seen = new Map<number, number[]>();
  for (let i = 0; i < MOST_PEOPLE; i++) {
    const day = dayOf(births, draw(seed, i));
    const before = seen.get(day) ?? [];
    if (before.length === need - 1) return { people: i + 1, day, earlier: before };
    seen.set(day, [...before, i]);
  }
  return null;
}

/** The people at the first match in each of `count` rooms, the rooms of the seeds `seed`, `seed + 1` …. */
export function rooms(variant: Variant, births: Births, seed: number, count: number): (number | null)[] {
  seedOk(seed);
  wholeIn(count, MOST_ROOMS, `0 to ${MOST_ROOMS} rooms`);
  return Array.from({ length: count }, (_, r) => firstMatch(variant, births, (seed + r) >>> 0)?.people ?? null);
}

/** The calendar day `day` (from 0) as its month and its day of the month, both from 1. */
export function dateOf(day: number): [number, number] {
  wholeIn(day, CALENDAR_DAYS - 1, `a day of the calendar is 0 to ${CALENDAR_DAYS - 1}`);
  let month = 0;
  let rest = day;
  while (rest >= MONTH_DAYS[month]) {
    rest -= MONTH_DAYS[month];
    month += 1;
  }
  return [month + 1, rest + 1];
}
