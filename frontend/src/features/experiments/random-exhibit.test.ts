/**
 * The draw behind the random button: never the exhibit the visitor comes
 * from, within the topic asked, and none twice before all have been shown.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { EXHIBITS } from "./exhibits";
import { drawExhibit, forgetSeen, markSeen, randomHref, readDraw } from "./random-exhibit";

beforeEach(forgetSeen);

/** A generator that walks 0, 1/n, 2/n …: every draw a different index. */
const steps = (n: number) => {
  let i = 0;
  return () => (i++ % n) / n;
};

describe("the random exhibit", () => {
  it("never leads to the exhibit the visitor comes from", () => {
    for (let i = 0; i < 200; i++) {
      forgetSeen();
      expect(drawExhibit({ from: "chair" }).exhibit).not.toBe("chair");
    }
  });

  it("keeps to the topic asked", () => {
    for (let i = 0; i < 50; i++) expect(drawExhibit({ topic: "light" }).topics).toContain("light");
  });

  it("shows every exhibit once before any twice, and then starts again", () => {
    const drawn: string[] = [];
    const random = steps(7);
    for (let i = 0; i < EXHIBITS.length; i++) {
      const entry = drawExhibit({}, random);
      markSeen(entry.exhibit);
      drawn.push(entry.exhibit);
    }
    expect(new Set(drawn).size).toBe(EXHIBITS.length);
    // All seen: the next draw is any again, not none.
    expect(EXHIBITS.map((e) => e.exhibit)).toContain(drawExhibit({}, random).exhibit);
  });

  it("counts an exhibit seen by any way in, not only by the button", () => {
    for (const entry of EXHIBITS.slice(1)) markSeen(entry.exhibit);
    expect(drawExhibit({}).exhibit).toBe(EXHIBITS[0].exhibit);
  });

  it("writes and reads its address, and leaves out what it does not know", () => {
    expect(randomHref()).toBe("/random");
    expect(randomHref("cone", "light")).toBe("/random?from=cone&topic=light");
    expect(readDraw(new URLSearchParams("from=cone&topic=light"))).toEqual({ from: "cone", topic: "light" });
    expect(readDraw(new URLSearchParams("from=nothing&topic=gossip"))).toEqual({ from: undefined, topic: undefined });
  });
});
