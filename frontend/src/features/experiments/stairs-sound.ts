import { useCallback, useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";

/**
 * The clap and its echoes, in the browser: one buffer, a clap at the start and
 * a copy of it at every moment the port says a step's or a picket's echo is
 * back (`arrivalsS` in `simulate/stairs.ts` and `simulate/picketfence.ts`).
 * Nothing is tuned: the tone the reader hears is only the echoes' spacing, as
 * at the stairs (Bilsen's repetition pitch).
 *
 * **In step with the picture** (Marcel, 2026-12-27: in slow motion the sound was
 * over while the drawing still moved). In slow motion the copies come as much
 * later, each at its full pitch: one hears them singly, a rattle that slows down
 * as the tone would fall, and only in real time do they run together to a tone.
 * Stretching the tone itself would be a sound no fence makes.
 *
 * As `useClicks`: **silent until asked** (nothing is built while `on` is
 * false, and a browser lets audio start only after a gesture, which the switch
 * and the clap are), closed when turned off, so a forgotten tab holds no audio
 * device; **nothing stored**, the switch is the page's state; where there is
 * no Web Audio, `available` is false and `play` does nothing.
 */

/** The whole at full level: a clap, not a bang. */
const MASTER = 0.5;
/** Each echo against the clap: every one as strong, as the model takes them. */
const ECHO = 0.3;
/** The clap's length and how fast it rises and dies away, s: two hands, not a spark (our choice, no hand was measured). Longer than the
 *  closest echoes' spacing, which blurs no tone: copies of any one sound, evenly spaced, repeat with the spacing. */
const CLAP_S = 0.016;
const RISE_S = 0.0002;
const FADE_S = 0.0022;
/** The hollow between the hands: the noise is strongest round this pitch, Hz, and how wide round it; and how much bare noise is left. */
const HOLLOW_HZ = 1500;
const HOLLOW_Q = 0.8;
const BARE = 0.35;
/** Silence before the clap and after the last echo, s. */
const LEAD_S = 0.02;
const TAIL_S = 0.08;

/** The clap: noise from a fixed seed (the same clap every time) through the hands' hollow, dying away, its peak 1. */
function clapOf(rate: number): Float32Array {
  const out = new Float32Array(Math.max(1, Math.round(CLAP_S * rate)));
  // A band-pass of the second order (R. Bristow-Johnson's cookbook, peak gain 1).
  const w = (2 * Math.PI * HOLLOW_HZ) / rate;
  const alpha = Math.sin(w) / (2 * HOLLOW_Q);
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  // Park and Miller's minimal standard: exact in a double, unlike a 32-bit multiplier.
  let seed = 12345;
  let peak = 0;
  for (let i = 0; i < out.length; i++) {
    seed = (seed * 16807) % 2147483647;
    const x = 2 * (seed / 2147483647) - 1;
    const y = (alpha * (x - x2) + 2 * Math.cos(w) * y1 - (1 - alpha) * y2) / (1 + alpha);
    [x2, x1, y2, y1] = [x1, x, y1, y];
    const t = i / rate;
    out[i] = (y + BARE * x) * (1 - Math.exp(-t / RISE_S)) * Math.exp(-t / FADE_S);
    peak = Math.max(peak, Math.abs(out[i]));
  }
  return out.map((v) => v / peak);
}

/** The samples of a clap and a weaker copy at every arrival, s after it, at `speed` of real time; no louder than 1 where many meet. */
export function clapSamples(rate: number, arrivals: readonly number[], speed: number): Float32Array<ArrayBuffer> {
  const last = arrivals.length ? arrivals[arrivals.length - 1] : 0;
  const data = new Float32Array(Math.ceil((LEAD_S + last / speed + TAIL_S) * rate) + 1);
  const one = clapOf(rate);
  const add = (at: number, gain: number) => {
    const start = Math.round((LEAD_S + at / speed) * rate);
    for (let i = 0; i < one.length && start + i < data.length; i++) data[start + i] += gain * one[i];
  };
  add(0, 1);
  for (const a of arrivals) add(a, ECHO);
  const peak = data.reduce((most, v) => Math.max(most, Math.abs(v)), 0);
  return peak > 1 ? data.map((v) => v / peak) : data;
}

interface ClapEcho {
  available: boolean;
  /** The clap and its echoes at `speed` of real time, from `from` s after the clap on; what still sounds stops. */
  play: (arrivals: readonly number[], speed?: number, from?: number) => void;
  stop: () => void;
}

export function useClapEcho(on: boolean): ClapEcho {
  const graph = useRef<{ context: AudioContext; master: GainNode } | null>(null);
  const sounding = useRef<AudioBufferSourceNode | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const master = context.createGain();
    master.gain.value = MASTER;
    master.connect(context.destination);
    graph.current = { context, master };
    return () => {
      graph.current = null;
      sounding.current = null;
      void context.close();
    };
  }, [on, Context]);

  const stop = useCallback(() => {
    sounding.current?.stop();
    sounding.current = null;
  }, []);

  const play = useCallback(
    (arrivals: readonly number[], speed = 1, from = 0) => {
      stop();
      const g = graph.current;
      if (!g) return;
      const samples = clapSamples(g.context.sampleRate, arrivals, speed);
      const buffer = g.context.createBuffer(1, samples.length, g.context.sampleRate);
      buffer.copyToChannel(samples, 0);
      const source = g.context.createBufferSource();
      source.buffer = buffer;
      source.connect(g.master);
      source.start(0, from > 0 ? LEAD_S + from / speed : 0);
      sounding.current = source;
    },
    [stop],
  );

  return { available: Context !== null, play, stop };
}
