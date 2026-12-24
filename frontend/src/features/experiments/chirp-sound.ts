import { useCallback, useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import {
  chirpMassSun,
  endHz,
  hzBefore,
  hzFromEnd,
  SOUND_S,
  timeToZeroS,
  wavesToZero,
  type Setup,
} from "./simulate/chirp";

/**
 * The wave of two bodies as a sound, in the browser: one buffer, made sample by
 * sample from the port (`simulate/chirp.ts`), from 20 Hz or three seconds before
 * the end up to the bodies' touch, at real speed. Its loudness follows the wave's
 * strength; only against the pair's own end, since the real wave is far below
 * anything a loudspeaker or an ear could follow.
 *
 * As `useClapEcho` (`stairs-sound.ts`): **silent until asked** (nothing is built
 * while `on` is false), closed when turned off, so a forgotten tab holds no audio
 * device; **nothing stored**; where there is no Web Audio, `available` is false
 * and `play` does nothing.
 */

/** The whole at full level. */
const MASTER = 0.5;
/** How long it swells at the start and dies away at the end, s: a cut would click. */
const SWELL_S = 0.03;
const FADE_S = 0.004;

/** The pair of a `Setup`: what the sound depends on. */
type Pair = Pick<Setup, "mass_1_sun" | "mass_2_sun">;

/** The wave's samples, its tone `higher` times the real one. */
function samples(pair: Pair, higher: number, rate: number): Float32Array<ArrayBuffer> {
  const { mass_1_sun: m1, mass_2_sun: m2 } = pair;
  const chirp = chirpMassSun(m1, m2);
  const end = endHz(m1, m2);
  const rest = timeToZeroS(chirp, end);
  const from = timeToZeroS(chirp, hzFromEnd(m1, m2, SOUND_S));
  const out = new Float32Array(Math.max(1, Math.round((from - rest) * rate)));
  const total = wavesToZero(chirp, hzBefore(chirp, from));
  for (let i = 0; i < out.length; i++) {
    const hz = hzBefore(chirp, from - i / rate);
    const waves = total - wavesToZero(chirp, hz);
    const edge = Math.min(1, i / (SWELL_S * rate), (out.length - i) / (FADE_S * rate));
    out[i] = edge * (hz / end) ** (2 / 3) * Math.sin(2 * Math.PI * higher * waves);
  }
  return out;
}

export function useChirpSound(on: boolean): { available: boolean; play: (pair: Pair, higher: number) => void } {
  const graph = useRef<{ context: AudioContext; master: GainNode; source: AudioBufferSourceNode | null } | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const master = context.createGain();
    master.gain.value = MASTER;
    master.connect(context.destination);
    graph.current = { context, master, source: null };
    return () => {
      graph.current = null;
      void context.close();
    };
  }, [on, Context]);

  const play = useCallback((pair: Pair, higher: number) => {
    const g = graph.current;
    if (!g) return;
    // A second press begins anew, not on top of the first.
    g.source?.stop();
    const data = samples(pair, higher, g.context.sampleRate);
    const buffer = g.context.createBuffer(1, data.length, g.context.sampleRate);
    buffer.copyToChannel(data, 0);
    const source = g.context.createBufferSource();
    source.buffer = buffer;
    source.connect(g.master);
    source.start();
    g.source = source;
  }, []);

  return { available: Context !== null, play };
}
