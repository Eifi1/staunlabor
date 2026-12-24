import { useEffect, useRef, type RefObject } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";

/**
 * The clap in the room made audible: a rush of noise that falls by 60 dB in the
 * port's time, let through only round the pitch the model holds for (512 Hz).
 * No recording, no single echoes, and not how loud the room would be: every
 * room starts at the same level.
 *
 * As `useClapEcho`: **silent until asked** (nothing is built while `on` is
 * false, and a browser lets audio start only after a gesture, which the switch
 * is), closed when turned off; **nothing stored**; where there is no Web Audio
 * `available` is false.
 */

/** The peak at full level: a clap in a room, not at the ear. */
const MASTER = 0.5;
/** Sabine's pitch, and an octave round it. */
const PITCH_HZ = 512;
const OCTAVE_Q = 1.41;
/** The clap's rise, s, so that it starts without a click. */
const RISE_S = 0.002;

/** Noise whose energy falls by 60 dB in `time` s: its pressure by a thousand. */
function ringing(context: AudioContext, time: number): AudioBuffer {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil(time * rate), rate);
  const data = buffer.getChannelData(0);
  const each = Math.exp(-Math.log(1000) / (time * rate));
  const rise = RISE_S * rate;
  let loud = 1;
  for (let i = 0; i < data.length; i += 1) {
    data[i] = (2 * Math.random() - 1) * loud * Math.min(1, i / rise);
    loud *= each;
  }
  return buffer;
}

/** Plays a clap that rings for `time` s while `playing`, in step with the page's clock (s since the clap);
 *  `clap` counts the claps, so that a second one starts it anew. */
export function useRoomSound(
  on: boolean,
  playing: boolean,
  time: number,
  clap: number,
  clock: RefObject<number>,
): { available: boolean } {
  const graph = useRef<{ context: AudioContext; into: AudioNode } | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const into = context.createBiquadFilter();
    into.type = "bandpass";
    into.frequency.value = PITCH_HZ;
    into.Q.value = OCTAVE_Q;
    const master = context.createGain();
    master.gain.value = MASTER;
    into.connect(master);
    master.connect(context.destination);
    graph.current = { context, into };
    return () => {
      graph.current = null;
      void context.close();
    };
  }, [on, Context]);

  // After the graph's effect, so that the sound switched on while it rings starts at once.
  useEffect(() => {
    const g = graph.current;
    if (!on || !playing || !g || clock.current >= time) return;
    const source = g.context.createBufferSource();
    source.buffer = ringing(g.context, time);
    source.connect(g.into);
    source.start(0, clock.current);
    return () => source.stop();
  }, [on, playing, time, clap, clock]);

  return { available: Context !== null };
}
