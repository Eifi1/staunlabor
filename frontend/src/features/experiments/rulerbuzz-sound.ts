import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { swing, type Motion } from "./simulate/rulerbuzz";

/**
 * The two rulers to be heard at their true pitch, one after the other: the long one, then the short one, while the drawing
 * runs slowed.
 *
 * What is played is the tip's acceleration, worked out from the port's swing: a pure tone with the finger at the edge, a
 * kinked one with the finger behind it. What it does not do: the overtones the slap throws up, the table's own sound. Both
 * rulers are played equally loud.
 *
 * As `useTones`: **silent until asked** (nothing is built while `on` is false, and a browser lets audio start only after a
 * gesture, which the switch is), closed when turned off; **nothing stored**; where there is no Web Audio `available` is
 * false and nothing sounds.
 */

const MASTER = 0.2;
/** How many swings of each ruler are played, the pause after them, s, and the share of the end that is faded out. */
const SWINGS = 40;
const PAUSE_S = 0.4;
const FADE = 0.1;

/** One ruler's samples, its loudest 1, and the pause after it. */
function plucked(motion: Motion, rate: number): Float32Array {
  const sounding = Math.round((SWINGS / motion.tone_hz) * rate);
  const out = new Float32Array(sounding + Math.round(PAUSE_S * rate));
  let loudest = 0;
  for (let n = 0; n < sounding; n += 1) {
    const tip = swing(motion, n / rate);
    // Each half is a piece of a sine: its acceleration is the place times the square of its own frequency.
    out[n] = -tip * (tip > 0 ? motion.up_hz : motion.down_hz) ** 2 * Math.min(1, (1 - n / sounding) / FADE);
    loudest = Math.max(loudest, Math.abs(out[n]));
  }
  return out.map((v) => v / loudest);
}

/** Plays the long ruler and the short one in turn while `on`. */
export function useRulers(on: boolean, whole: Motion, half: Motion): { available: boolean } {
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

  // After the context's own effect: another ruler is another loop into the same context.
  useEffect(() => {
    const made = context.current;
    if (!on || !made) return;
    const [first, second] = [whole, half].map((motion) => plucked(motion, made.sampleRate));
    const buffer = made.createBuffer(1, first.length + second.length, made.sampleRate);
    const samples = buffer.getChannelData(0);
    samples.set(first);
    samples.set(second, first.length);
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
  }, [on, whole, half, Context]);

  return { available: Context !== null };
}
