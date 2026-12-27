import { useCallback, useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { line, RATE_HZ, type Press } from "./simulate/dtmf";

/**
 * A pressed key as the exchange hears it, two fifths of a second of it: the port's own samples, tones and noise, 8000 a second.
 *
 * Not `useTones`, which has no noise. As the others: **silent until asked** (nothing is built while `on` is false, and a
 * browser lets audio start only after a gesture, which the switch is), closed when turned off; **nothing stored**; where
 * there is no Web Audio `available` is false. Loud noise makes the whole no louder, only the tones in it softer.
 */

/** The whole sound's effective value, as a share of the loudest the device can play. */
const LEVEL = 0.07;
/** How long a key sounds and how softly it begins and ends, s. */
const KEY_S = 0.4;
const EDGE_S = 0.01;

export function useKeySound(on: boolean): { available: boolean; play: (press: Press) => void } {
  const context = useRef<AudioContext | null>(null);
  const playing = useRef<AudioBufferSourceNode | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const made = new Context();
    context.current = made;
    return () => {
      context.current = null;
      playing.current = null;
      void made.close();
    };
  }, [on, Context]);

  const play = useCallback((press: Press) => {
    const at = context.current;
    if (!at) return;
    playing.current?.stop();
    const samples = line(press, Math.round(KEY_S * RATE_HZ));
    const size = LEVEL / Math.sqrt(1 + 10 ** (press.noise_db / 10));
    const edge = EDGE_S * RATE_HZ;
    const buffer = at.createBuffer(1, samples.length, RATE_HZ);
    const data = buffer.getChannelData(0);
    samples.forEach((x, n) => {
      const soft = Math.min(1, n / edge, (samples.length - 1 - n) / edge);
      data[n] = Math.max(-1, Math.min(1, size * soft * x));
    });
    const source = at.createBufferSource();
    source.buffer = buffer;
    source.connect(at.destination);
    source.start();
    playing.current = source;
  }, []);

  return { available: Context !== null, play };
}
