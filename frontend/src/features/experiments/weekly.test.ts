import { describe, expect, it } from "vitest";
import {
  WEEKLY_BY_TOPICS,
  WEEKLY_EPOCH,
  dayIn,
  nextExhibit,
  weekOf,
  weeklyExhibit,
  weeklyHistory,
  type WeeklyMember,
} from "./weekly";
import { EXHIBITS, type Exhibit, type Topic } from "./exhibits";

const DAY_MS = 86_400_000;
const after = (day: string, n: number) => new Date(Date.parse(day) + n * DAY_MS).toISOString().slice(0, 10);

/** The `count` weeks from `start` (a Monday) on, with their exhibits. */
const weeksFrom = (start: string, count: number, pool?: readonly WeeklyMember[]) =>
  weeklyHistory(after(start, 7 * count), count, pool)
    .map((pick) => pick.exhibit)
    .reverse();

const topicsOf = new Map<Exhibit, readonly Topic[]>(EXHIBITS.map((entry) => [entry.exhibit, entry.topics]));
const TOPICS = [...new Set(EXHIBITS.flatMap((entry) => entry.topics))];
const shownBefore = Math.round((Date.parse(WEEKLY_BY_TOPICS) - Date.parse(WEEKLY_EPOCH)) / (7 * DAY_MS));

describe("the experiment of the week", () => {
  it("starts on a Monday, and the topics take over on a later one", () => {
    expect(new Date(`${WEEKLY_EPOCH}T00:00:00Z`).getUTCDay()).toBe(1);
    expect(weekOf(WEEKLY_EPOCH)).toBe(WEEKLY_EPOCH);
    expect(weekOf(WEEKLY_BY_TOPICS)).toBe(WEEKLY_BY_TOPICS);
    expect(shownBefore).toBeGreaterThan(0);
  });

  it("is one exhibit from Monday to Sunday, and the next week's from the Monday after", () => {
    const monday = after(WEEKLY_BY_TOPICS, 7 * 20);
    const week = [0, 1, 2, 3, 4, 5, 6].map((n) => weeklyExhibit(after(monday, n)));
    expect(new Set(week).size).toBe(1);
    expect(weeklyExhibit(after(monday, 7))).not.toBe(week[0]);
    expect(weekOf(after(monday, 6))).toBe(monday);
    expect(weekOf(after(monday, 7))).toBe(after(monday, 7));
  });

  it("shows the first week's exhibit on the days before the epoch", () => {
    expect(weeklyExhibit(after(WEEKLY_EPOCH, -3))).toBe(weeklyExhibit(WEEKLY_EPOCH));
    expect(weeklyExhibit(after(WEEKLY_EPOCH, -30))).toBe(weeklyExhibit(WEEKLY_EPOCH));
  });

  it("keeps the weeks the site showed before the topics took over", () => {
    // The earlier rule's first round, as the live site showed it from the
    // epoch on. Should the topics take over later, its next weeks go on the
    // end (weekly.ts says which), never another exhibit.
    expect(weeksFrom(WEEKLY_EPOCH, shownBefore)).toEqual(["cradle", "waterwheel", "wave", "coriolis", "sky"]);
  });

  it("shows every exhibit once before any a second time, the weeks shown before included", () => {
    // Those shipped by the rule's start alone: a later series' exhibits come in between.
    const pool = EXHIBITS.filter((entry) => entry.since <= WEEKLY_BY_TOPICS);
    const shipped = pool.length;
    const weeks = weeksFrom(WEEKLY_EPOCH, shipped + 1, pool);
    expect(new Set(weeks.slice(0, shipped)).size).toBe(shipped);
    expect(weeks.slice(0, shipped)).toContain(weeks[shipped]);
  });

  it("takes next an exhibit shown least, from the topics shown least, and of those the ones shown longest ago", () => {
    const weeks = weeksFrom(WEEKLY_EPOCH, shownBefore + 120);
    const shown = new Map<Exhibit, number>();
    const about = new Map<Topic, number>();
    const latest = new Map<Topic, number>();
    weeks.forEach((exhibit, week) => {
      if (week >= shownBefore) {
        const monday = after(WEEKLY_EPOCH, 7 * week);
        const open = EXHIBITS.filter((entry) => entry.since <= monday);
        const fewest = Math.min(...open.map((entry) => shown.get(entry.exhibit) ?? 0));
        const rarest = (entry: (typeof EXHIBITS)[number]) => Math.min(...entry.topics.map((t) => about.get(t) ?? 0));
        const least = open.filter((entry) => (shown.get(entry.exhibit) ?? 0) === fewest);
        const picked = least.find((entry) => entry.exhibit === exhibit);
        expect(picked, `${monday}: ${exhibit} was shown more than others`).toBeDefined();
        expect(rarest(picked!), `${monday}: ${exhibit}`).toBe(Math.min(...least.map(rarest)));
        const lately = (entry: (typeof EXHIBITS)[number]) => Math.max(...entry.topics.map((t) => latest.get(t) ?? -1));
        const rare = least.filter((entry) => rarest(entry) === rarest(picked!));
        expect(lately(picked!), `${monday}: ${exhibit}`).toBe(Math.min(...rare.map(lately)));
      }
      shown.set(exhibit, (shown.get(exhibit) ?? 0) + 1);
      for (const topic of topicsOf.get(exhibit) ?? []) {
        about.set(topic, (about.get(topic) ?? 0) + 1);
        latest.set(topic, week);
      }
    });
  });

  it("does not bring a topic back the week after it was shown", () => {
    const weeks = weeksFrom(WEEKLY_BY_TOPICS, 150);
    weeks.slice(1).forEach((exhibit, i) => {
      const before = topicsOf.get(weeks[i]) ?? [];
      expect(
        (topicsOf.get(exhibit) ?? []).filter((topic) => before.includes(topic)),
        `${weeks[i]}, ${exhibit}`,
      ).toEqual([]);
    });
  });

  it("shows the plates in the first week of the rule", () => {
    // Pinned: a later series ships after this Monday, so it must not move it.
    expect(weeklyExhibit(WEEKLY_BY_TOPICS)).toBe("plates");
  });

  it("keeps the topics with an exhibit still to show within two weeks of each other", () => {
    const weeks = weeksFrom(WEEKLY_EPOCH, shownBefore + 200);
    const about = new Map<Topic, number>();
    const seen = new Set<Exhibit>();
    weeks.forEach((exhibit, week) => {
      seen.add(exhibit);
      for (const topic of topicsOf.get(exhibit) ?? []) about.set(topic, (about.get(topic) ?? 0) + 1);
      // By then the rule has had a turn at every topic. A small topic (twelve
      // to fifteen exhibits) runs out before the others and waits for the next turn.
      if (week >= shownBefore + TOPICS.length) {
        const waiting = TOPICS.filter((topic) =>
          EXHIBITS.some((entry) => !seen.has(entry.exhibit) && entry.topics.includes(topic)),
        );
        const counts = waiting.map((topic) => about.get(topic) ?? 0);
        expect(Math.max(...counts) - Math.min(...counts), `week ${week}`).toBeLessThanOrEqual(2);
      }
    });
  });

  it("takes a new exhibit in from the Monday after it ships, the weeks before it as they were", () => {
    const pool: WeeklyMember[] = EXHIBITS.map(({ exhibit, since, topics }) => ({ exhibit, since, topics }));
    const before = weeksFrom(WEEKLY_EPOCH, shownBefore + 30, pool);
    // A newcomer about a topic no exhibit has, shipping on a Wednesday ten
    // weeks into the rule: every week before is as it was, and the next
    // Monday is its, a topic never shown being the least shown of all.
    const ships = after(WEEKLY_BY_TOPICS, 7 * 10 + 2);
    const joined = [...pool, { exhibit: "newcomer" as Exhibit, since: ships, topics: ["new" as Topic] }];
    const afterwards = weeksFrom(WEEKLY_EPOCH, shownBefore + 30, joined);
    expect(afterwards.slice(0, shownBefore + 11)).toEqual(before.slice(0, shownBefore + 11));
    expect(afterwards[shownBefore + 11]).toBe("newcomer");
  });

  it("never shows one exhibit two weeks running, however few there are", () => {
    for (const count of [2, 3, 4]) {
      const pool = EXHIBITS.slice(0, count).map(({ exhibit, topics }) => ({ exhibit, since: WEEKLY_EPOCH, topics }));
      const weeks = weeksFrom(WEEKLY_BY_TOPICS, count * 20, pool);
      weeks.slice(1).forEach((exhibit, i) => expect(exhibit).not.toBe(weeks[i]));
    }
  });

  it("breaks a tie the same way whatever the order the exhibits were made in", () => {
    const pool: WeeklyMember[] = EXHIBITS.map(({ exhibit, since, topics }) => ({ exhibit, since, topics }));
    for (const key of ["2027-01-04", "2027-06-07", "2031-02-03"]) {
      const picked = nextExhibit(pool, new Map(), new Map(), new Map(), key);
      expect(nextExhibit([...pool].reverse(), new Map(), new Map(), new Map(), key)).toBe(picked);
    }
    // Not the first exhibit made: with no counts at all, the hash decides.
    expect(nextExhibit(pool, new Map(), new Map(), new Map(), "2027-01-04")).not.toBe(pool[0].exhibit);
  });

  it("lists the weeks before this one by their Mondays, the most recent first, and nothing before the epoch", () => {
    // A Thursday in the epoch's eleventh week.
    const today = after(WEEKLY_EPOCH, 7 * 10 + 3);
    const weeks = weeklyHistory(today, 7);
    expect(weeks.map((pick) => pick.week)).toEqual([9, 8, 7, 6, 5, 4, 3].map((n) => after(WEEKLY_EPOCH, 7 * n)));
    weeks.forEach((pick) => expect(pick.exhibit).toBe(weeklyExhibit(after(pick.week, 4))));
    expect(weeklyHistory(after(WEEKLY_EPOCH, 7 * 2 + 6), 7).map((pick) => pick.week)).toEqual([
      after(WEEKLY_EPOCH, 7),
      WEEKLY_EPOCH,
    ]);
    expect(weeklyHistory(after(WEEKLY_EPOCH, 6), 7)).toEqual([]);
    expect(weeklyHistory(after(WEEKLY_EPOCH, -10), 7)).toEqual([]);
  });

  it("turns the week at midnight in Zurich, an hour before it does in UTC in November", () => {
    expect(dayIn(new Date("2026-11-12T22:30:00Z"))).toBe("2026-11-12");
    expect(dayIn(new Date("2026-11-12T23:30:00Z"))).toBe("2026-11-13");
    expect(dayIn(new Date("2026-07-01T22:30:00Z"))).toBe("2026-07-02");
    // Sunday 29 November, 23:30 in Zurich, is Monday's week there.
    expect(weekOf(dayIn(new Date("2026-11-29T22:30:00Z")))).toBe("2026-11-23");
    expect(weekOf(dayIn(new Date("2026-11-29T23:30:00Z")))).toBe("2026-11-30");
  });
});
