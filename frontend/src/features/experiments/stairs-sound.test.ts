/** The clap and its echoes as samples and as the hook plays them: in step with the picture, stopped with it, a tone from the spacing. */
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { arrivalsS } from "./simulate/picketfence";
import { clapSamples, useClapEcho } from "./stairs-sound";

const RATE = 48_000;
/** The hook's silence before the clap, s. */
const LEAD_S = 0.02;

/** How alike the samples from `from` s on, `long` s of them, are to themselves `lag` samples later: 1 for a repetition. */
function likeness(data: Float32Array, from: number, long: number, lag: number): number {
  const [start, count] = [Math.round(from * RATE), Math.round(long * RATE)];
  let [both, a, b] = [0, 0, 0];
  for (let i = start; i < start + count; i++) {
    both += data[i] * data[i + lag];
    a += data[i] ** 2;
    b += data[i + lag] ** 2;
  }
  return both / Math.sqrt(a * b);
}

/** A stand-in for Web Audio that records what is started and stopped. */
class FakeContext {
  static started: Array<{ offset: number; seconds: number; stopped: boolean }> = [];
  sampleRate = RATE;
  destination = {};
  createGain() {
    return { gain: { value: 1 }, connect: () => undefined };
  }
  createBuffer(_: number, length: number) {
    return { length, copyToChannel: () => undefined };
  }
  createBufferSource() {
    const record = { offset: 0, seconds: 0, stopped: false };
    const source = {
      buffer: { length: 0 },
      connect: () => undefined,
      start: (_: number, offset: number) => {
        FakeContext.started.push(Object.assign(record, { offset, seconds: source.buffer.length / RATE }));
      },
      stop: () => {
        record.stopped = true;
      },
    };
    return source;
  }
  close() {
    return Promise.resolve();
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  FakeContext.started = [];
});

describe("the clap and its echoes", () => {
  it("makes the tone of the pickets' spacing, though the clap is longer than it", () => {
    const line = arrivalsS({ spacing_m: 0.15, pickets: 100, distance_m: 0, beside_m: 3 });
    const data = clapSamples(RATE, line, 1);
    // 343 m/s over twice 15 cm: 1143 Hz, 42 samples.
    expect(likeness(data, LEAD_S + 0.04, 0.03, 42)).toBeGreaterThan(0.95);
    expect(likeness(data, LEAD_S + 0.04, 0.03, 31)).toBeLessThan(0.5);
  });

  it("brings each echo as much later as the picture is slower, and is never louder than 1", () => {
    const [real, slow] = [1, 0.05].map((speed) => clapSamples(RATE, [0.02, 0.09], speed));
    expect(real.length / RATE).toBeCloseTo(LEAD_S + 0.09 + 0.08, 3);
    expect(slow.length / RATE).toBeCloseTo(LEAD_S + 1.8 + 0.08, 3);
    const at = (s: number) => slow.slice(Math.round((LEAD_S + s) * RATE)).findIndex((v) => Math.abs(v) > 0.02) / RATE;
    expect(at(0.1)).toBeCloseTo(0.3, 2);
    const many = clapSamples(RATE, arrivalsS({ spacing_m: 0.15, pickets: 1177, distance_m: 20, beside_m: 0 }), 1);
    expect(many.reduce((most, v) => Math.max(most, Math.abs(v)), 0)).toBeLessThanOrEqual(1);
  });

  it("goes on from where the picture is, and stops with it", () => {
    vi.stubGlobal("AudioContext", FakeContext);
    const { result } = renderHook(() => useClapEcho(true));
    act(() => result.current.play([0.02, 0.09], 0.05));
    act(() => result.current.play([0.02, 0.09], 0.05, 0.03));
    expect(FakeContext.started.map((s) => s.stopped)).toEqual([true, false]);
    expect(FakeContext.started[0].offset).toBe(0);
    expect(FakeContext.started[1].offset).toBeCloseTo(LEAD_S + 0.6, 6);
    act(() => result.current.stop());
    expect(FakeContext.started[1].stopped).toBe(true);
  });

  it("builds nothing while off", () => {
    vi.stubGlobal("AudioContext", FakeContext);
    const { result } = renderHook(() => useClapEcho(false));
    act(() => result.current.play([0.02]));
    expect(FakeContext.started).toHaveLength(0);
  });
});
