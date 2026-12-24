import { useCallback, useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { REACH, rebuilt, rounding, type Setup } from "./simulate/sampling";

/**
 * The tone as it is played and as it comes back from the numbers, a good second of each; and, while the page's tone
 * climbs, the tone that comes back, followed without a break.
 *
 * Not `useTones`: what comes back carries its rounding error, so it is not a sine but the port's own curve, worked out
 * for the device's sampling rate. While the tone climbs the rounding is left away; the page says so.
 *
 * As the others: **silent until asked** (nothing is built while `on` is false), closed when turned off, **nothing
 * stored**; where there is no Web Audio, `available` is false and nothing sounds.
 */

/** A full swing of the tone, as a share of the loudest the device can play. */
const LEVEL = 0.12;
/** How long a tone lasts and how softly it begins and ends, s. */
const TONE_S = 1.2;
const EDGE_S = 0.03;
/** How fast the followed tone takes its next pitch, s. */
const GLIDE_S = 0.02;

/** The tone made from the numbers, at the device's sampling rate. Each sample's rounding is worked out once: every
 *  moment of the tone asks for the same 32, and asked for one by one they held the page for a quarter of a second. */
function fromNumbers(setup: Setup, data: Float32Array, rate: number) {
  const last = Math.ceil((data.length / rate) * setup.rate_hz) + REACH;
  const kept = Float64Array.from({ length: last + REACH + 1 }, (_, i) => rounding(setup, i - REACH));
  for (let i = 0; i < data.length; i += 1) data[i] = rebuilt(setup, i / rate, (n) => kept[n + REACH]);
}

interface Voice {
  source: AudioScheduledSourceNode;
  gain: GainNode;
}

interface Graph {
  context: AudioContext;
  playing: Voice | null;
  /** The climbing tone's oscillator, while it climbs. */
  followed: OscillatorNode | null;
}

/** Ends whatever sounds, softly. */
function hush(g: Graph) {
  if (g.playing) {
    const now = g.context.currentTime;
    g.playing.gain.gain.cancelScheduledValues(now);
    g.playing.gain.gain.setTargetAtTime(0, now, EDGE_S / 3);
    g.playing.source.stop(now + 2 * EDGE_S);
  }
  g.playing = null;
  g.followed = null;
}

/** Lets `source` sound through a gain of its own, from naught to the page's level. */
function begin(g: Graph, source: AudioScheduledSourceNode) {
  hush(g);
  const now = g.context.currentTime;
  const gain = g.context.createGain();
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(LEVEL, now + EDGE_S);
  source.connect(gain);
  gain.connect(g.context.destination);
  source.start(now);
  g.playing = { source, gain };
  return { gain: gain.gain, now };
}

export function useSampler(on: boolean): {
  available: boolean;
  play: (setup: Setup, from: "tone" | "numbers") => void;
  follow: (hz: number) => void;
  stop: () => void;
} {
  const graph = useRef<Graph | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    graph.current = { context, playing: null, followed: null };
    return () => {
      graph.current = null;
      void context.close();
    };
  }, [on, Context]);

  const stop = useCallback(() => {
    if (graph.current) hush(graph.current);
  }, []);

  const play = useCallback((setup: Setup, from: "tone" | "numbers") => {
    const g = graph.current;
    if (!g) return;
    const rate = g.context.sampleRate;
    const buffer = g.context.createBuffer(1, Math.ceil(TONE_S * rate), rate);
    const data = buffer.getChannelData(0);
    if (from === "numbers") fromNumbers(setup, data, rate);
    else for (let i = 0; i < data.length; i += 1) data[i] = Math.cos((2 * Math.PI * setup.tone_hz * i) / rate);
    const source = g.context.createBufferSource();
    source.buffer = buffer;
    const { gain, now } = begin(g, source);
    gain.setValueAtTime(LEVEL, now + TONE_S - EDGE_S);
    gain.linearRampToValueAtTime(0, now + TONE_S);
  }, []);

  const follow = useCallback((hz: number) => {
    const g = graph.current;
    if (!g) return;
    if (g.followed) {
      g.followed.frequency.setTargetAtTime(hz, g.context.currentTime, GLIDE_S);
      return;
    }
    const oscillator = g.context.createOscillator();
    oscillator.frequency.value = hz;
    begin(g, oscillator);
    g.followed = oscillator;
  }, []);

  return { available: Context !== null, play, follow, stop };
}
