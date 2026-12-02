/**
 * The draw behind the random button: never the exhibit the visitor comes
 * from, within the topic asked, and none twice before all have been shown.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EXHIBITS } from "./exhibits";

/** Each test a fresh tab: the module, and with it what it has seen, loaded anew. */
let draw: typeof import("./random-exhibit");
beforeEach(async () => {
  vi.resetModules();
  draw = await import("./random-exhibit");
});

/** A generator that walks 0, 1/n, 2/n …: every draw a different index. */
const steps = (n: number) => {
  let i = 0;
  return () => (i++ % n) / n;
};

describe("the random exhibit", () => {
  it("never leads to the exhibit the visitor comes from", () => {
    for (let i = 0; i < 200; i++) expect(draw.drawExhibit({ from: "chair" }).exhibit).not.toBe("chair");
  });

  it("keeps to the topic asked", () => {
    for (let i = 0; i < 50; i++) expect(draw.drawExhibit({ topic: "light" }).topics).toContain("light");
  });

  it("shows every exhibit once before any twice, and then starts again", () => {
    const drawn: string[] = [];
    const random = steps(7);
    for (let i = 0; i < EXHIBITS.length; i++) {
      const entry = draw.drawExhibit({}, random);
      draw.markSeen(entry.exhibit);
      drawn.push(entry.exhibit);
    }
    expect(new Set(drawn).size).toBe(EXHIBITS.length);
    // All seen: the next draw is any again, not none.
    expect(EXHIBITS.map((e) => e.exhibit)).toContain(draw.drawExhibit({}, random).exhibit);
  });

  it("counts an exhibit seen by any way in, not only by the button", () => {
    for (const entry of EXHIBITS.slice(1)) draw.markSeen(entry.exhibit);
    expect(draw.drawExhibit({}).exhibit).toBe(EXHIBITS[0].exhibit);
  });

  it("writes and reads its address, and leaves out what it does not know", () => {
    expect(draw.randomHref()).toBe("/random");
    expect(draw.randomHref("cone", "light")).toBe("/random?from=cone&topic=light");
    expect(draw.readDraw(new URLSearchParams("from=cone&topic=light"))).toEqual({ from: "cone", topic: "light" });
    expect(draw.readDraw(new URLSearchParams("from=nothing&topic=gossip"))).toEqual({
      from: undefined,
      topic: undefined,
    });
  });
});
