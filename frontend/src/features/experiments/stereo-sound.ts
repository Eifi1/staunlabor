import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";

/**
 * A sung note from the reader's own two loudspeakers, one of them as much louder and earlier as
 * the sliders say: the one thing on this page the reader's own ears can check. The seat of the
 * drawing is left out, for the reader's own seat adds its differences by itself.
 *
 * What it does not do: record a singer (it is a sum of partials with two humps, an "ah" of sorts),
 * or work in headphones as from loudspeakers: there each ear hears one channel alone.
 *
 * As `useTones`: **silent until asked** (nothing is built while `on` is false, and a browser lets
 * audio start only after a gesture, which the switch is), closed when turned off; **nothing
 * stored**; where there is no Web Audio `available` is false and nothing happens.
 */

const MASTER = 0.2;
/** The note, its partials, its length within the loop, its rise and fall, s; its slow waver, in hertz and as a share. */
const NOTE = { hz: 220, partials: 14, lasts: 1.5, loop: 2, edge: 0.12, waver_hz: 5, waver: 0.004 } as const;
/** Where the voice's partials are strongest, and how wide, Hz: a spoken "ah", roughly. */
const HUMPS = [
  { hz: 700, wide: 130, high: 1 },
  { hz: 1150, wide: 160, high: 0.6 },
  { hz: 2600, wide: 250, high: 0.25 },
] as const;
/** How fast a slider's new value is reached, s: no click. */
const GLIDE_S = 0.03;
/** The longest delay a loudspeaker is given, s. */
const LONGEST_S = 0.01;

/** One turn of the loop, its loudest sample 1. */
function sung(rate: number): Float32Array<ArrayBuffer> {
  const levels = Array.from({ length: NOTE.partials }, (_, i) => {
    const hz = NOTE.hz * (i + 1);
    return HUMPS.reduce((sum, h) => sum + h.high * Math.exp(-(((hz - h.hz) / h.wide) ** 2)), 0.15 / (i + 1));
  });
  const samples = new Float32Array(Math.round(NOTE.loop * rate));
  let loudest = 0;
  for (let n = 0; n < samples.length; n += 1) {
    const t = n / rate;
    const swell = Math.min(1, t / NOTE.edge, (NOTE.lasts - t) / NOTE.edge);
    if (swell <= 0) continue;
    const turns =
      NOTE.hz * t -
      ((NOTE.hz * NOTE.waver) / (2 * Math.PI * NOTE.waver_hz)) * Math.cos(2 * Math.PI * NOTE.waver_hz * t);
    let sum = 0;
    for (let i = 0; i < levels.length; i += 1) sum += levels[i] * Math.sin(2 * Math.PI * (i + 1) * turns);
    samples[n] = swell * sum;
    loudest = Math.max(loudest, Math.abs(samples[n]));
  }
  return samples.map((v) => v / loudest);
}

interface Side {
  gain: GainNode;
  delay: DelayNode;
}

export function useSinger(on: boolean, levelDb: number, leadMs: number): { available: boolean } {
  const graph = useRef<{ context: AudioContext; left: Side; right: Side } | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const master = context.createGain();
    master.gain.value = MASTER;
    master.connect(context.destination);
    const both = context.createChannelMerger(2);
    both.connect(master);
    const samples = sung(context.sampleRate);
    const buffer = context.createBuffer(1, samples.length, context.sampleRate);
    buffer.copyToChannel(samples, 0);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const [left, right] = [0, 1].map((channel): Side => {
      const gain = context.createGain();
      const delay = context.createDelay(LONGEST_S);
      source.connect(gain).connect(delay).connect(both, 0, channel);
      return { gain, delay };
    });
    source.start();
    graph.current = { context, left, right };
    return () => {
      graph.current = null;
      void context.close();
    };
  }, [on, Context]);

  useEffect(() => {
    const g = graph.current;
    if (!on || !g) return;
    const now = g.context.currentTime;
    // The louder one stays as loud as it is, the other is turned down; the later one waits.
    g.left.gain.gain.setTargetAtTime(10 ** (Math.min(0, -levelDb) / 20), now, GLIDE_S);
    g.right.gain.gain.setTargetAtTime(10 ** (Math.min(0, levelDb) / 20), now, GLIDE_S);
    g.left.delay.delayTime.setTargetAtTime(Math.max(0, leadMs) / 1000, now, GLIDE_S);
    g.right.delay.delayTime.setTargetAtTime(Math.max(0, -leadMs) / 1000, now, GLIDE_S);
  }, [on, levelDb, leadMs]);

  return { available: Context !== null };
}
