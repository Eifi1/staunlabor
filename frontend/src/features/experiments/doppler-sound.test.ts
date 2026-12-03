import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HIGHEST_PLAYED_HZ, LOWEST_PLAYED_HZ, VOICES, playedHz, useGlidingTones } from "./doppler-sound";

/** A stand-in for Web Audio that records what the hook builds and asks. */
class FakeContext {
  static made: FakeContext[] = [];
  currentTime = 0;
  closed = false;
  destination = {};
  gains: number[][] = [];
  oscillators: Array<{ type: string; pitches: number[]; started: boolean; stopped: boolean }> = [];
  constructor() {
    FakeContext.made.push(this);
  }
  createGain() {
    const targets: number[] = [];
    this.gains.push(targets);
    return { gain: { value: 1, setTargetAtTime: (v: number) => targets.push(v) }, connect: () => undefined };
  }
  createOscillator() {
    const record = { type: "", pitches: [] as number[], started: false, stopped: false };
    this.oscillators.push(record);
    return {
      set type(value: string) {
        record.type = value;
      },
      frequency: { value: 0, setTargetAtTime: (v: number) => record.pitches.push(v) },
      connect: () => undefined,
      start: () => {
        record.started = true;
      },
      stop: () => {
        record.stopped = true;
      },
    };
  }
  close() {
    this.closed = true;
    return Promise.resolve();
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  FakeContext.made = [];
});

describe("the passing car's tone", () => {
  it("builds nothing and makes no sound while off", () => {
    vi.stubGlobal("AudioContext", FakeContext);
    const { result } = renderHook(() => useGlidingTones(false, [{ hz: 440, level: 1 }], 0.5));
    expect(result.current.available).toBe(true);
    expect(FakeContext.made).toHaveLength(0);
  });

  it("says so where the browser has no Web Audio", () => {
    vi.stubGlobal("AudioContext", undefined);
    const { result } = renderHook(() => useGlidingTones(true, [{ hz: 440, level: 1 }], 0.5));
    expect(result.current.available).toBe(false);
  });

  it("retunes its sines every frame without building them anew, a second one silent until it has a note", () => {
    vi.stubGlobal("AudioContext", FakeContext);
    const { rerender } = renderHook(({ voices }) => useGlidingTones(true, voices, 0.5), {
      initialProps: { voices: [{ hz: 478.8, level: 0.5 }] },
    });
    const context = FakeContext.made[0];
    expect(context.oscillators).toHaveLength(VOICES);
    expect(context.oscillators.every((o) => o.type === "sine" && o.started)).toBe(true);
    expect(context.oscillators[0].pitches.at(-1)).toBe(478.8);
    // The first gain is the master's: half volume, shared by the two voices.
    expect(context.gains[0].at(-1)).toBeCloseTo((0.2 * 0.5) / VOICES);
    expect(context.gains.slice(1).map((g) => g.at(-1))).toEqual([0.5, 0]);
    rerender({
      voices: [
        { hz: 184.2, level: 0.2 },
        { hz: 888.2, level: 2 },
      ],
    });
    expect(FakeContext.made).toHaveLength(1);
    expect(context.oscillators.map((o) => o.pitches.at(-1))).toEqual([184.2, 888.2]);
    expect(context.gains.slice(1).map((g) => g.at(-1))).toEqual([0.2, 1]);
  });

  it("builds as many sines as a page asks, the master shared among them, and builds anew for another count", () => {
    vi.stubGlobal("AudioContext", FakeContext);
    const partials = [0, 1, 2, 3, 4, 5].map((k) => ({ hz: 65.4 * 2 ** k, level: 0.5 }));
    const { rerender } = renderHook(({ count }) => useGlidingTones(true, partials.slice(0, count), 1, count), {
      initialProps: { count: 6 },
    });
    const context = FakeContext.made[0];
    expect(context.oscillators).toHaveLength(6);
    expect(context.gains[0].at(-1)).toBeCloseTo(0.2 / 6);
    expect(context.oscillators.map((o) => o.pitches.at(-1))).toEqual(partials.map((p) => p.hz));
    rerender({ count: 2 });
    expect(context.closed).toBe(true);
    expect(FakeContext.made).toHaveLength(2);
    expect(FakeContext.made[1].oscillators).toHaveLength(2);
  });

  it("plays a pitch without bound at the speaker's top, and none below hearing", () => {
    expect(playedHz(26287)).toBe(HIGHEST_PLAYED_HZ);
    expect(HIGHEST_PLAYED_HZ).toBe(4000);
    expect(playedHz(5)).toBe(LOWEST_PLAYED_HZ);
    expect(playedHz(440)).toBe(440);
  });

  it("closes its context when turned off, so no audio device is held", () => {
    vi.stubGlobal("AudioContext", FakeContext);
    const { rerender } = renderHook(({ on }) => useGlidingTones(on, [{ hz: 440, level: 1 }], 1), {
      initialProps: { on: true },
    });
    const context = FakeContext.made[0];
    rerender({ on: false });
    expect(context.closed).toBe(true);
    expect(context.oscillators.every((o) => o.stopped)).toBe(true);
  });
});
