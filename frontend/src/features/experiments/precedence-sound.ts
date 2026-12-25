import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import type { Echo } from "./simulate/precedence";

/**
 * Speech of a sort, or single clicks, from the reader's own two loudspeakers, the right one as much later and louder as the
 * sliders say: the one thing on this page the reader's own ears can check.
 *
 * What it does not do: speak words (each syllable is a sum of partials with two humps, one of four vowels), or work in
 * headphones as from loudspeakers, where each ear hears one side alone.
 *
 * As `useTones`: **silent until asked** (nothing is built while `on` is false, and a browser lets audio start only after a
 * gesture, which the switch is), closed when turned off; **nothing stored**; where there is no Web Audio `available` is false
 * and nothing happens.
 */

const MASTER = 0.22;
/** The voice's pitch, Hz, a syllable each, and how many partials it has. */
const PITCHES = [128, 142, 134, 118];
const PARTIALS = 24;
/** The syllables' vowels: the two humps where their partials are strongest, Hz (a, e, o, i, roughly), and the humps' width. */
const VOWELS = [
  [730, 1200],
  [480, 1900],
  [450, 820],
  [290, 2200],
];
const HUMP_HZ = 160;
/** The share of a syllable's time that sounds; the rest is the gap to the next. */
const SOUNDS = 0.75;
/** A click a second and a bit, a thousandth of a second long. */
const CLICK = { every: 1.2, lasts: 0.001 };
/** How fast a slider's new value is reached, s: no click. */
const GLIDE_S = 0.03;

export type SoundKind = "speech" | "click";

/** How loud the voice is `ms` after it began, 0 to 1: one swell a syllable. */
export function swell(ms: number, speed: number): number {
  if (ms < 0) return 0;
  const within = (((ms * speed) / 1000) % 1) / SOUNDS;
  return within < 1 ? Math.sin(Math.PI * within) : 0;
}

/** One turn of the loop, its loudest sample 1: a syllable of each vowel, or a click. */
function turn(kind: SoundKind, speed: number, rate: number): Float32Array<ArrayBuffer> {
  if (kind === "click") {
    const samples = new Float32Array(Math.round(CLICK.every * rate));
    return samples.fill(1, 0, Math.max(1, Math.round(CLICK.lasts * rate)));
  }
  const long = Math.round(rate / speed);
  const samples = new Float32Array(long * VOWELS.length);
  VOWELS.forEach((humps, k) => {
    const levels = Array.from({ length: PARTIALS }, (_, i) =>
      humps.reduce((sum, hz, h) => sum + Math.exp(-(((PITCHES[k] * (i + 1) - hz) / HUMP_HZ) ** 2)) / (h + 1), 0.05),
    );
    for (let n = 0; n < long; n += 1) {
      const t = n / rate;
      const loud = swell(1000 * t, speed);
      if (loud === 0) continue;
      let sum = 0;
      for (let i = 0; i < PARTIALS; i += 1) sum += levels[i] * Math.sin(2 * Math.PI * PITCHES[k] * (i + 1) * t);
      samples[k * long + n] = loud * sum;
    }
  });
  const loudest = samples.reduce((most, v) => Math.max(most, Math.abs(v)), 0);
  return samples.map((v) => v / loudest);
}

interface Graph {
  context: AudioContext;
  left: GainNode;
  right: GainNode;
  delay: DelayNode;
}

export function useTwoSpeakers(on: boolean, kind: SoundKind, echo: Echo): { available: boolean } {
  const graph = useRef<Graph | null>(null);
  const Context = audioContextClass();
  const { delay_ms, level_db, speed } = echo;

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const master = context.createGain();
    master.gain.value = MASTER;
    master.connect(context.destination);
    const both = context.createChannelMerger(2);
    both.connect(master);
    const left = context.createGain();
    const right = context.createGain();
    const delay = context.createDelay(1);
    left.connect(both, 0, 0);
    right.connect(delay).connect(both, 0, 1);
    graph.current = { context, left, right, delay };
    return () => {
      graph.current = null;
      void context.close();
    };
  }, [on, Context]);

  // After the graph's own effect: another sound or another speed is another loop into the same graph.
  useEffect(() => {
    const g = graph.current;
    if (!on || !g) return;
    const samples = turn(kind, speed, g.context.sampleRate);
    const buffer = g.context.createBuffer(1, samples.length, g.context.sampleRate);
    buffer.copyToChannel(samples, 0);
    const source = g.context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(g.left);
    source.connect(g.right);
    source.start();
    return () => {
      source.stop();
      source.disconnect();
    };
  }, [on, kind, speed, Context]);

  useEffect(() => {
    const g = graph.current;
    if (!on || !g) return;
    const now = g.context.currentTime;
    // The louder one stays as loud as it is, the other is turned down.
    g.left.gain.setTargetAtTime(10 ** (Math.min(0, -level_db) / 20), now, GLIDE_S);
    g.right.gain.setTargetAtTime(10 ** (Math.min(0, level_db) / 20), now, GLIDE_S);
    g.delay.delayTime.setTargetAtTime(delay_ms / 1000, now, GLIDE_S);
  }, [on, delay_ms, level_db, Context]);

  return { available: Context !== null };
}
