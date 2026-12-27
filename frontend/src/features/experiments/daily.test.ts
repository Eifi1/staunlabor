/// <reference types="node" />
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { describe, expect, it } from "vitest";
import cases from "./daily-cases.json";
import { dailyWalk, dayIn, reckonedDaily, type DailyMember } from "./daily";
import { DAILY_FROM, SHOWN_WEEKS } from "./daily-start";
import { EXHIBITS, type Exhibit, type Topic } from "./exhibits";

// Not `new URL("…", import.meta.url)`: Vite rewrites that into a served URL.
const DIR = path.dirname(fileURLToPath(import.meta.url));
const SERVERS = path.join(DIR, "../../../../backend/staunlabor/domain/exhibits.json");
const START = "2027-03-01";
const LAST = [...EXHIBITS].map((entry) => entry.since).sort()[EXHIBITS.length - 1];

const after = (day: string, n: number) => new Date(Date.parse(day) + n * 86_400_000).toISOString().slice(0, 10);
const exhibitsOf = (picks: { exhibit: Exhibit }[]) => picks.map((pick) => pick.exhibit);

describe("the experiment of the day, reckoned in the browser", () => {
  it("picks the days the server's rule picks", () => {
    const walk = dailyWalk(cases.start, cases.days.length, EXHIBITS.slice(0, cases.members));
    expect(exhibitsOf(walk)).toEqual(cases.days);
  });

  it("knows the exhibits, the topics and the start the server knows", () => {
    // Stale after a new exhibit: node scripts/write-catalogue.mjs
    const server = JSON.parse(readFileSync(SERVERS, "utf8")) as Record<string, unknown>;
    expect(server).toEqual({
      from: DAILY_FROM,
      weeks: SHOWN_WEEKS,
      exhibits: EXHIBITS.map(({ exhibit, since, topics }) => ({ exhibit, since, topics })),
    });
  });

  it("shows every exhibit once before any a second time", () => {
    const walk = exhibitsOf(dailyWalk(LAST, 121, EXHIBITS.slice(0, 120)));
    expect(new Set(walk.slice(0, 120)).size).toBe(120);
    expect(walk.slice(0, 120)).toContain(walk[120]);
  });

  it("counts an exhibit shown in a week before as shown", () => {
    const members = EXHIBITS.slice(0, 40);
    const walk = exhibitsOf(dailyWalk(LAST, 39, members, [members[7].exhibit]));
    expect(walk).not.toContain(members[7].exhibit);
    expect(new Set(walk).size).toBe(39);
  });

  it("does not bring a topic back the day after, over the first months", () => {
    const topicsOf = new Map(EXHIBITS.map((entry) => [entry.exhibit, entry.topics]));
    const walk = exhibitsOf(dailyWalk(LAST, 100, EXHIBITS));
    walk.slice(1).forEach((exhibit, i) => {
      const before = topicsOf.get(walk[i]) ?? [];
      expect(
        (topicsOf.get(exhibit) ?? []).filter((topic) => before.includes(topic)),
        `${walk[i]}, ${exhibit}`,
      ).toEqual([]);
    });
  });

  it("takes a new exhibit in from the day it ships, the days before it as they were", () => {
    const members: DailyMember[] = [...EXHIBITS.slice(0, 60)];
    const newcomer = { exhibit: "newcomer" as Exhibit, since: after(START, 10), topics: ["new" as Topic] };
    const without = exhibitsOf(dailyWalk(START, 30, members));
    const joined = exhibitsOf(dailyWalk(START, 30, [...members, newcomer]));
    expect(joined.slice(0, 10)).toEqual(without.slice(0, 10));
    expect(joined[10]).toBe("newcomer");
  });

  it("never shows one exhibit two days running, however few there are", () => {
    for (const count of [2, 3, 4]) {
      const walk = exhibitsOf(dailyWalk(START, count * 20, EXHIBITS.slice(0, count)));
      walk.slice(1).forEach((exhibit, i) => expect(exhibit).not.toBe(walk[i]));
    }
  });

  it("lists the last seven days, the latest first, and fewer in the first week", () => {
    const later = reckonedDaily(after(DAILY_FROM, 12));
    expect(later.today.day).toBe(after(DAILY_FROM, 12));
    expect(later.past.map((pick) => pick.day)).toEqual([11, 10, 9, 8, 7, 6, 5].map((n) => after(DAILY_FROM, n)));
    expect(later.past[0].exhibit).toBe(reckonedDaily(after(DAILY_FROM, 11)).today.exhibit);
    expect(reckonedDaily(DAILY_FROM).past).toEqual([]);
    expect(reckonedDaily(after(DAILY_FROM, 2)).past).toHaveLength(2);
  });

  it("has an exhibit for a clock set before the start", () => {
    expect(reckonedDaily("2020-01-01").today.exhibit).toBe(reckonedDaily(DAILY_FROM).today.exhibit);
  });
});

describe("whose day it is", () => {
  it("turns at midnight in Zurich, in winter and in summer", () => {
    expect(dayIn(new Date("2026-12-28T22:59:59Z"))).toBe("2026-12-28");
    expect(dayIn(new Date("2026-12-28T23:00:00Z"))).toBe("2026-12-29");
    expect(dayIn(new Date("2027-07-05T21:59:59Z"))).toBe("2027-07-05");
    expect(dayIn(new Date("2027-07-05T22:00:00Z"))).toBe("2027-07-06");
  });
});
