/**
 * The experiment of the week: next, the one from what has been shown least.
 *
 * One exhibit a week, Monday to Sunday (Marcel, 2026-11-20: "Stelle auf
 * Experiment of the week um"; it was one a day before). Since
 * {@link WEEKLY_BY_TOPICS} each week's exhibit is, of the exhibits shipped by
 * its Monday (Marcel, 2026-12-21: "Keine Unterscheidung nach Erstelldatum, nur
 * nach bereits behandelt und als nächstes ein Exponat, das aus den am
 * wenigsten vorgestellten Bereichen kommt"):
 *
 * 1. one **shown the fewest times** so far, so one never shown while there is
 *    one, and no exhibit twice before every other has had its turn; and not
 *    last week's, when all have had as many turns;
 * 2. of those, one whose **least shown topic** has been shown least often: a
 *    topic's count is the weeks whose exhibit was about it, from the epoch on,
 *    so the topics the weeks have touched least come next;
 * 3. of those, one whose topics were **shown longest ago**, by the one of them
 *    shown last (Marcel, 2026-12-23: "nach Unterrepräsentierung sortiert (Themen
 *    und zuletzt gezeigt)"): the counts alone brought a topic back within four
 *    weeks 23 times in three years, this never, worked out that day with the
 *    live site's 190 exhibits;
 * 4. of those, one whose **most shown topic** has been shown least often, so
 *    an exhibit only about a rare topic comes before one also about a common
 *    one;
 * 5. a tie, and early there are many, goes by a hash of the week and the
 *    exhibit: the same for everybody, and not the order the exhibits were
 *    made in.
 *
 * So:
 *
 * - **the same for everybody, and on every reload**: the pick is a function of
 *   the date, worked out in the browser, with no server, no table and nothing
 *   anyone has to do; the weeks are walked from the epoch, a few hundred steps
 *   for a decade, and the past ones are the same walk ({@link weeklyHistory});
 * - **a new exhibit takes its turn as soon as it ships**, when its topics'
 *   counts call for it; it waits for no round. A week already shown does not
 *   move: a week's exhibit depends only on the weeks before it and on what
 *   had shipped by its Monday, so `since` is still the day an exhibit
 *   **ships** (a date in the past would change weeks already shown);
 * - **no exhibit two weeks running** while there is another (rule 1).
 *
 * **The weeks before {@link WEEKLY_BY_TOPICS}** are what the site showed by its
 * earlier rule, a random draw in rounds of every exhibit with a memory
 * (2026-11-12 to 2026-12-27, `docs/experiments.md`), kept here as shown
 * ({@link SHOWN}): that rule held a new exhibit back to the next round, most
 * of a year, and is gone. Should the new rule start a week later, the old
 * rule's next weeks go on the end of `SHOWN`: chladni (2026-12-28), peg
 * (2027-01-04), foucault, plates, maxwell (worked out on 2026-12-21).
 *
 * The week is Zurich's (`Europe/Zurich`), not the reader's: one week's
 * exhibit should be one exhibit, whoever asks. It turns at midnight between
 * Sunday and Monday there.
 *
 * What it deliberately does not do: pick from what this reader has tried. The
 * week's exhibit is one for everybody, so that "this week's" means the same
 * thing to two people.
 */

import { EXHIBITS, type Exhibit, type Topic } from "./exhibits";

/**
 * The first Monday of the first week. Nothing before it has an exhibit of its
 * own: a day before it shows this week's. It must not move once it has
 * shipped: the week's exhibit would change under the readers.
 */
export const WEEKLY_EPOCH = "2026-11-23";

/**
 * The first week drawn by the topics: the Monday after the deploy that brings
 * the rule (provisional until then, as a series' start day is).
 */
export const WEEKLY_BY_TOPICS = "2026-12-28";

/** The exhibits of the weeks from the epoch to {@link WEEKLY_BY_TOPICS}, as the
 *  site showed them: one a week, the earlier rule's first round. */
const SHOWN: readonly Exhibit[] = ["cradle", "waterwheel", "wave", "coriolis", "sky"];

/** Whose calendar a week is. */
export const WEEKLY_ZONE = "Europe/Zurich";

const DAY_MS = 86_400_000;

/** One exhibit the weeks may show, the day it ships, and what it is about. */
export interface WeeklyMember {
  exhibit: Exhibit;
  since: string;
  topics?: readonly Topic[];
}

/** A week, by its Monday, and the exhibit it had. */
export interface WeeklyPick {
  week: string;
  exhibit: Exhibit;
}

/** Every exhibit, from the day it ships. */
const POOL: readonly WeeklyMember[] = EXHIBITS.map(({ exhibit, since, topics }) => ({ exhibit, since, topics }));

/** A calendar day, `YYYY-MM-DD`, as days since 1970-01-01. */
function dayNumber(day: string): number {
  const [y, m, d] = day.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS);
}

function dayString(n: number): string {
  return new Date(n * DAY_MS).toISOString().slice(0, 10);
}

/** The Monday on or before day `n` (a day number). 1970-01-01, day 0, was a
 *  Thursday, so Mondays are the days with (n + 3) a multiple of seven. */
function mondayOf(n: number): number {
  return n - ((((n + 3) % 7) + 7) % 7);
}

/** The Monday of the week `day` (`YYYY-MM-DD`) is in. */
export function weekOf(day: string): string {
  return dayString(mondayOf(dayNumber(day)));
}

/** The calendar day it is in `zone` at `now`, `YYYY-MM-DD`. Read from the
 *  formatter's parts, not from a locale's format of the whole date, which is
 *  a convention ICU may change. */
export function dayIn(now: Date = new Date(), zone: string = WEEKLY_ZONE): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** FNV-1a over `text`: a tie-break that is the same in every browser and
 *  follows neither the alphabet nor the order the exhibits were made in. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

/** The rule's ranks for one exhibit, compared in order, the lowest first. */
function ranks(
  member: WeeklyMember,
  shown: ReadonlyMap<Exhibit, number>,
  about: ReadonlyMap<Topic, number>,
  last: ReadonlyMap<Topic, number>,
  key: string,
  previous: Exhibit | undefined,
): number[] {
  const topics = member.topics ?? [];
  const counts = topics.map((topic) => about.get(topic) ?? 0);
  return [
    shown.get(member.exhibit) ?? 0,
    member.exhibit === previous ? 1 : 0,
    counts.length ? Math.min(...counts) : 0,
    Math.max(-1, ...topics.map((topic) => last.get(topic) ?? -1)),
    counts.length ? Math.max(...counts) : 0,
    hash(`${key}:${member.exhibit}`),
  ];
}

/**
 * The next exhibit by the rule, of `members`: shown the fewest times
 * (`shown`, by exhibit), not `previous` if another has as few, then from the
 * least shown topic (`about`, by topic), then of topics shown longest ago
 * (`last`, the number of each one's latest week), then the least shown most common
 * topic, then the hash of `key` and the exhibit. The weeks use it with a
 * week's Monday as `key`; anything else that presents the exhibits one after
 * another can use it with its own counts.
 */
export function nextExhibit(
  members: readonly WeeklyMember[],
  shown: ReadonlyMap<Exhibit, number>,
  about: ReadonlyMap<Topic, number>,
  last: ReadonlyMap<Topic, number>,
  key: string,
  previous?: Exhibit,
): Exhibit {
  let best = members[0];
  let bestRanks = ranks(best, shown, about, last, key, previous);
  for (const member of members.slice(1)) {
    const r = ranks(member, shown, about, last, key, previous);
    const i = r.findIndex((value, j) => value !== bestRanks[j]);
    if (i !== -1 && r[i] < bestRanks[i]) {
      best = member;
      bestRanks = r;
    }
  }
  return best.exhibit;
}

/** The exhibits of the weeks 0 to `last` (counted from the epoch's), walked
 *  from the epoch: what was shown, then the rule, week by week. */
function picks(last: number, pool: readonly WeeklyMember[]): Exhibit[] {
  const topicsOf = new Map(pool.map((m) => [m.exhibit, m.topics ?? []]));
  const shown = new Map<Exhibit, number>();
  const about = new Map<Topic, number>();
  const latest = new Map<Topic, number>();
  const out: Exhibit[] = [];
  const epoch = dayNumber(WEEKLY_EPOCH);
  const byTopics = weekNumber(WEEKLY_BY_TOPICS);
  for (let week = 0; week <= last; week++) {
    const monday = dayString(epoch + 7 * week);
    const members = pool.filter((m) => m.since <= monday);
    const exhibit =
      week < byTopics
        ? SHOWN[week]
        : members.length
          ? nextExhibit(members, shown, about, latest, monday, out.at(-1))
          : undefined;
    if (exhibit === undefined) break;
    out.push(exhibit);
    shown.set(exhibit, (shown.get(exhibit) ?? 0) + 1);
    for (const topic of topicsOf.get(exhibit) ?? []) {
      about.set(topic, (about.get(topic) ?? 0) + 1);
      latest.set(topic, week);
    }
  }
  return out;
}

/** The week `day` is in, counted from the epoch's (0), and never before it. */
function weekNumber(day: string): number {
  return Math.max(0, (mondayOf(dayNumber(day)) - dayNumber(WEEKLY_EPOCH)) / 7);
}

/** The exhibit of the week `day` (`YYYY-MM-DD`) is in; a day before the epoch
 *  has the epoch's week's. `pool` for a test's own exhibits, or left out for
 *  the site's. */
export function weeklyExhibit(day: string, pool: readonly WeeklyMember[] = POOL): Exhibit {
  const n = weekNumber(day);
  return picks(n, pool)[n];
}

/** The `count` weeks before the one `day` is in, the most recent first, none
 *  before the epoch's; `pool` as for {@link weeklyExhibit}. */
export function weeklyHistory(day: string, count: number, pool: readonly WeeklyMember[] = POOL): WeeklyPick[] {
  const epoch = dayNumber(WEEKLY_EPOCH);
  const last = (mondayOf(dayNumber(day)) - epoch) / 7 - 1;
  const first = Math.max(last - count + 1, 0);
  if (first > last) return [];
  return picks(last, pool)
    .slice(first)
    .map((exhibit, i) => ({ week: dayString(epoch + 7 * (first + i)), exhibit }))
    .reverse();
}
