import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";

/**
 * The bell to be heard in real time: strokes on a small gong, as many a second as the engine says, while the drawing runs
 * twenty times slowed.
 *
 * What it does not do: sound like a particular bell. The gong's three partials and their fading are chosen by ear and said
 * to be so on the page; the arm's hum and the spark's crackle are left out.
 *
 * As `useTones`: **silent until asked** (nothing is built while `on` is false, and a browser lets audio start only after a
 * gesture, which the switch is), closed when turned off; **nothing stored**; where there is no Web Audio `available` is
 * false and nothing sounds.
 */

const MASTER = 0.18;
/** The gong's partials: pitch, Hz, level, and the time to fade to 1/e, s. */
const PARTIALS = [
  { hz: 1180, level: 1, fades_s: 0.25 },
  { hz: 2870, level: 0.6, fades_s: 0.14 },
  { hz: 5010, level: 0.3, fades_s: 0.07 },
];
/** How long one stroke is worked out, s, and about how long the loop is. */
const STROKE_S = 1.2;
const LOOP_S = 1;

/** One stroke's samples. */
function stroke(rate: number): Float32Array {
  return Float32Array.from({ length: Math.round(STROKE_S * rate) }, (_, n) => {
    const t = n / rate;
    return PARTIALS.reduce((sum, p) => sum + p.level * Math.exp(-t / p.fades_s) * Math.sin(2 * Math.PI * p.hz * t), 0);
  });
}

/** A loop of whole strokes, `perSecond` of them a second, each one's tail running on into the loop's beginning; its loudest
 *  sample 1. */
function ringing(perSecond: number, rate: number): Float32Array<ArrayBuffer> {
  const strokes = Math.max(1, Math.round(perSecond * LOOP_S));
  const out = new Float32Array(Math.round((strokes / perSecond) * rate));
  const one = stroke(rate);
  for (let k = 0; k < strokes; k += 1) {
    const from = Math.round((k / perSecond) * rate);
    for (let n = 0; n < one.length; n += 1) out[(from + n) % out.length] += one[n];
  }
  const loudest = out.reduce((most, v) => Math.max(most, Math.abs(v)), 0);
  return out.map((v) => v / loudest);
}

/** Rings while `on`, `perSecond` strokes a second; silent where that is naught. */
export function useDoorbell(on: boolean, perSecond: number): { available: boolean } {
  const context = useRef<AudioContext | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const made = new Context();
    context.current = made;
    return () => {
      context.current = null;
      void made.close();
    };
  }, [on, Context]);

  // After the context's own effect: another rate is another loop into the same context.
  useEffect(() => {
    const made = context.current;
    if (!on || !made || perSecond <= 0) return;
    const samples = ringing(perSecond, made.sampleRate);
    const buffer = made.createBuffer(1, samples.length, made.sampleRate);
    buffer.copyToChannel(samples, 0);
    const source = made.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = made.createGain();
    gain.gain.value = MASTER;
    source.connect(gain).connect(made.destination);
    source.start();
    return () => {
      source.stop();
      source.disconnect();
    };
  }, [on, perSecond, Context]);

  return { available: Context !== null };
}
