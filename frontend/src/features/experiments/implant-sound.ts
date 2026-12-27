/**
 * The implant's page made audible: the round the page draws, again and again, from the place its clock stands at. It plays the
 * sound as it goes in, or what the channels carry, each as one steady tone in the middle of its band or as a noise of its
 * band: how researchers let people with healthy ears hear what an implant keeps. All of it is a sum of sines, the noise too
 * (tones at random pitches inside the band), so nothing leaks from one band into the next.
 *
 * As `useGapSound`: **silent until asked** (nothing is built while `on` is false, and a browser lets audio start only after a
 * gesture, which the switch is), closed when turned off; **nothing stored**; where there is no Web Audio `available` is false.
 */

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { lengthOf, partialsOf, ROUNDS, sharesOf, type Sound } from "./implant-rounds";
import type { ImplantFigures } from "./simulate/implant";

/** What one hears: the sound itself, or its channels as tones or as noise. */
export type Heard = "original" | "tones" | "noise";
export const HEARD: readonly Heard[] = ["original", "tones", "noise"];

/** The effective value of every note and vowel, so that none is louder than another. */
const LOUD = 0.11;
/** How many tones make the noise of one band. */
const VOICES = 16;
/** Below this share of a vowel's power a channel is left out: it could not be heard beside the others. */
const LEAST_SHARE = 1e-5;
/** The rise and fall of a note, s. */
const EDGE_S = 0.02;
/** How fast a round stops or starts, s, so that a moved slider does not click. */
const FADE_S = 0.01;

/** One tone of the noise: its pitch, Hz, and where in its wave it starts. */
type Voice = readonly [hz: number, phase: number];

/** The noise of every band, drawn once: two notes in one band must sound alike. */
function noiseVoices(edges: readonly number[]): Voice[][] {
  return edges
    .slice(1)
    .map((high, i) =>
      Array.from({ length: VOICES }, (): Voice => [
        edges[i] + (high - edges[i]) * Math.random(),
        2 * Math.PI * Math.random(),
      ]),
    );
}

interface Take {
  sound: Sound;
  heard: Heard;
  shown: ImplantFigures;
  voiceHz: number;
}

/** The sines that sound during segment `at`: pitch, start in the wave, and size. */
function sinesOf(take: Take, at: number, noise: readonly Voice[][]): [number, number, number][] {
  const { sound, heard, shown, voiceHz } = take;
  if (heard === "original") {
    const partials = partialsOf(sound, shown, voiceHz, at);
    const size = Math.sqrt(partials.reduce((sum, [, strength]) => sum + strength ** 2, 0));
    return partials.map(([hz, strength]) => [hz, 0, strength / size]);
  }
  return sharesOf(sound, shown, at).flatMap((share, channel): [number, number, number][] => {
    if (share < LEAST_SHARE) return [];
    if (heard === "tones") return [[shown.centres_hz[channel], 0, Math.sqrt(share)]];
    return noise[channel].map(([hz, phase]) => [hz, phase, Math.sqrt(share / VOICES)]);
  });
}

/** The whole round as samples. */
function played(context: AudioContext, take: Take): AudioBuffer {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.round(lengthOf(take.sound) * rate), rate);
  const data = buffer.getChannelData(0);
  const noise = take.heard === "noise" ? noiseVoices(take.shown.edges_hz) : [];
  ROUNDS[take.sound].forEach(({ from, to }, at) => {
    const first = Math.round(from * rate);
    const count = Math.min(data.length, Math.round(to * rate)) - first;
    const edge = EDGE_S * rate;
    for (const [hz, phase, size] of sinesOf(take, at, noise)) {
      const turn = (2 * Math.PI * hz) / rate;
      const twice = 2 * Math.cos(turn);
      const tall = Math.SQRT2 * LOUD * size;
      let [before, now] = [Math.sin(phase - turn), Math.sin(phase)];
      for (let i = 0; i < count; i += 1) {
        data[first + i] += tall * Math.min(1, i / edge, (count - i) / edge) * now;
        [before, now] = [now, twice * now - before];
      }
    }
  });
  return buffer;
}

/** Plays the round while `on` and `playing`, from the page's `clock` (s into the round). */
export function useImplantSound(
  on: boolean,
  playing: boolean,
  { sound, heard, shown, voiceHz }: Take,
  clock: RefObject<number>,
): { available: boolean } {
  const graph = useRef<AudioContext | null>(null);
  const Context = audioContextClass();
  const take = useMemo(() => ({ sound, heard, shown, voiceHz }), [sound, heard, shown, voiceHz]);

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    graph.current = context;
    return () => {
      graph.current = null;
      void context.close();
    };
  }, [on, Context]);

  // After the graph's effect, so that a sound switched on in the middle of a round starts at once.
  useEffect(() => {
    const context = graph.current;
    if (!on || !playing || !context) return;
    const source = context.createBufferSource();
    source.buffer = played(context, take);
    source.loop = true;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, context.currentTime);
    gain.gain.linearRampToValueAtTime(1, context.currentTime + FADE_S);
    source.connect(gain);
    gain.connect(context.destination);
    source.start(0, clock.current % source.buffer.duration);
    return () => {
      gain.gain.setTargetAtTime(0, context.currentTime, FADE_S / 3);
      source.stop(context.currentTime + 2 * FADE_S);
    };
  }, [on, playing, take, clock]);

  return { available: Context !== null };
}
