/**
 * The ball cannon's drop as the page plays it (`cannon-playing.ts`): computed
 * a slice a frame, ahead of a clock that never runs past what is computed,
 * and in the end the engine's launch and drop, to the bit, as the port's
 * `Launching` and `Dropping` run them in one go (which `simulate.test.ts`
 * holds to the engine).
 */

import { describe, expect, it } from "vitest";
import { begin, compute, heightsAt, inImpact, over, reached, struck, tick } from "./cannon-playing";
import { G } from "./simulate/constants";
import { Dropping, Launching, MAX_S, start, type BallStack, type Launch } from "./simulate/cannon";

const stack = (sizes: number[], dropM = 1): BallStack => ({
  balls: sizes.map((d) => ({ diameter_m: d, density_kg_m3: 1100 })),
  drop_m: dropM,
  gap_m: 0,
  floor_restitution: 0.85,
  ball_restitution: 0.85,
  youngs_mpa: 3,
});

/** The launch, and the drop as long as the page watches it, each computed in one go. */
function whole(what: BallStack) {
  const up = new Launching(what).advance() as Launch;
  const climb = Math.max(up.apex_m - up.launch_height_m, 0);
  const watch = Math.min(Math.sqrt((2 * what.drop_m) / G) + 2 * Math.sqrt((2 * climb) / G) + 1, MAX_S);
  const dropping = new Dropping(what);
  dropping.end(watch);
  dropping.advance();
  return { up, drop: dropping.result() };
}

/** A clock for `compute`'s budget that moves on a millisecond each look: a frame
 *  of 10 ms is ten slices, whatever the machine running the test. */
function fakeNow() {
  let ms = 0;
  return () => (ms += 1);
}

describe("the ball cannon's drop, played a slice a frame", () => {
  it.each([
    ["the exhibit's three", [0.1, 0.07, 0.05]],
    ["five balls", [0.1, 0.07, 0.05, 0.035, 0.025]],
  ])("plays %s from the first frame and ends on the engine's launch and drop", (_name, sizes) => {
    const what = stack(sizes);
    const p = begin(what);
    const now = fakeNow();
    expect(heightsAt(p)).toEqual(start(what));
    let frames = 0;
    let sawImpact = false;
    while (!over(p) && frames < 5000) {
      compute(p, 10, now);
      const sampled = p.dropping.sampledS;
      tick(p, 1 / 60);
      expect(p.age).toBeLessThanOrEqual(sampled);
      sawImpact ||= inImpact(p, 0.01);
      frames += 1;
    }
    expect(over(p)).toBe(true);
    expect(sawImpact && struck(p) && reached(p)).toBe(true);
    const done = whole(what);
    expect(p.up).toEqual(done.up);
    expect(p.dropping.result()).toEqual(done.drop);
  });

  it("moves the stack in the first frame, before the launch is known", () => {
    const what = stack([0.1, 0.07, 0.05, 0.035, 0.025], 3);
    const p = begin(what);
    // A hundred looks at the clock: the fall in large steps, cheap, far ahead.
    compute(p, 100, fakeNow());
    tick(p, 1 / 60);
    expect(p.age).toBeCloseTo(1 / 60, 12);
    expect(p.up).toBeNull();
    expect(heightsAt(p)[0]).toBeLessThan(start(what)[0]);
  });
});
