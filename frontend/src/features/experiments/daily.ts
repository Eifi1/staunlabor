/**
 * The experiment of the day: next, the one from what has been shown least.
 *
 * One exhibit a day (Marcel, 2026-12-25; a week before that, since 2026-11-20).
 * **The server decides and remembers it** (`staunlabor/daily_exhibit.py`): the
 * days are fixed two weeks ahead in its database, where an admin may change one,
 * and `use-daily.ts` asks for today's and the last days'. This file is what the
 * page falls back on when the server does not answer: the same rule, walked from
 * {@link DAILY_FROM} in the browser, so that the front page never stands empty.
 *
 * The rule, of the exhibits shipped by the day (Marcel, 2026-12-21: "nur nach
 * bereits behandelt und als nächstes ein Exponat, das aus den am wenigsten
 * vorgestellten Bereichen kommt"):
 *
 * 1. one **shown the fewest times** so far, and not the day before's while
 *    another has as few;
 * 2. of those, one whose **least shown topic** has been shown least often;
 * 3. of those, one whose topics were **shown longest ago**, by the one of them
 *    shown last (Marcel, 2026-12-23: "Themen und zuletzt gezeigt");
 * 4. of those, one whose **most shown topic** has been shown least often, so an
 *    exhibit only about a rare topic comes before one also about a common one;
 * 5. a tie goes by a hash of the day and the exhibit: the same for everybody,
 *    and not the order the exhibits were made in.
 *
 * `daily.test.ts` and `tests/unit/test_daily_pick.py` hold the two to the same
 * days. They part where the walk cannot know: a day an admin chose, and a series
 * that shipped after its days were fixed. So the server's answer always goes first.
 *
 * The day is Zurich's (`Europe/Zurich`), not the reader's: one day's exhibit
 * should be one exhibit, whoever asks.
 */

import { DAILY_FROM, SHOWN_WEEKS } from "./daily-start";
import { EXHIBITS, type Exhibit, type Topic } from "./exhibits";

/** Whose calendar a day is. */
const DAILY_ZONE = "Europe/Zurich";

/** How many days before today the overview lists, as the server's `PAST`. */
const PAST = 7;

const DAY_MS = 86_400_000;

/** One exhibit the days may show, the day it ships, and what it is about. */
export interface DailyMember {
  exhibit: Exhibit;
  since: string;
  topics: readonly Topic[];
}

/** A day (`YYYY-MM-DD`) and the exhibit it shows. */
export interface DailyPick {
  day: string;
  exhibit: Exhibit;
}

/** Today's, and the days before it, the latest first. */
export interface Daily {
  today: DailyPick;
  past: DailyPick[];
}

/** The day `n` days after `day`. */
function daysAfter(day: string, n: number): string {
  return new Date(Date.parse(day) + n * DAY_MS).toISOString().slice(0, 10);
}

/** The calendar day it is in Zurich at `now`, `YYYY-MM-DD`. Read from the
 *  formatter's parts, not from a locale's format of the whole date, which is
 *  a convention ICU may change. */
export function dayIn(now: Date = new Date(), zone: string = DAILY_ZONE): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** FNV-1a over `text`: a tie-break that is the same in every browser and on the server. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

/** What was shown so far: how often each exhibit and each topic, and each topic's last turn. */
class Shown {
  private readonly times = new Map<Exhibit, number>();
  private readonly about = new Map<Topic, number>();
  private readonly last = new Map<Topic, number>();
  private previous: Exhibit | undefined;
  private turn = 0;

  add({ exhibit, topics }: Pick<DailyMember, "exhibit" | "topics">): void {
    this.times.set(exhibit, (this.times.get(exhibit) ?? 0) + 1);
    for (const topic of topics) {
      this.about.set(topic, (this.about.get(topic) ?? 0) + 1);
      this.last.set(topic, this.turn);
    }
    this.previous = exhibit;
    this.turn++;
  }

  /** The rule's ranks for one exhibit, compared in order, the lowest first. */
  ranks(member: DailyMember, day: string): number[] {
    const counts = member.topics.map((topic) => this.about.get(topic) ?? 0);
    return [
      this.times.get(member.exhibit) ?? 0,
      member.exhibit === this.previous ? 1 : 0,
      Math.min(...counts),
      Math.max(...member.topics.map((topic) => this.last.get(topic) ?? -1)),
      Math.max(...counts),
      hash(`${day}:${member.exhibit}`),
    ];
  }
}

/** Whether the ranks `a` come before `b`. */
function before(a: readonly number[], b: readonly number[]): boolean {
  const i = a.findIndex((value, j) => value !== b[j]);
  return i !== -1 && a[i] < b[i];
}

/** The `count` days from `start` on, picked one after the other from `members`,
 *  after `shown`; none for a day before the first exhibit ships. */
export function dailyWalk(
  start: string,
  count: number,
  members: readonly DailyMember[],
  shown: readonly Exhibit[] = [],
): DailyPick[] {
  const seen = new Shown();
  for (const exhibit of shown) seen.add(members.find((m) => m.exhibit === exhibit) ?? { exhibit, topics: [] });
  const out: DailyPick[] = [];
  for (let n = 0; n < count; n++) {
    const day = daysAfter(start, n);
    let best: { member: DailyMember; ranks: number[] } | undefined;
    for (const member of members) {
      if (member.since > day) continue;
      const ranks = seen.ranks(member, day);
      if (!best || before(ranks, best.ranks)) best = { member, ranks };
    }
    if (!best) continue;
    out.push({ day, exhibit: best.member.exhibit });
    seen.add(best.member);
  }
  return out;
}

/** The day's exhibit and the last days', reckoned here. A day before
 *  {@link DAILY_FROM}, a wrong clock's, has the first day's. */
export function reckonedDaily(day: string): Daily {
  const last = Math.max(0, Math.round((Date.parse(day) - Date.parse(DAILY_FROM)) / DAY_MS));
  const walk = dailyWalk(
    DAILY_FROM,
    last + 1,
    EXHIBITS,
    SHOWN_WEEKS.map(([, exhibit]) => exhibit),
  );
  return { today: { day, exhibit: walk[last].exhibit }, past: walk.slice(Math.max(0, last - PAST), last).reverse() };
}
