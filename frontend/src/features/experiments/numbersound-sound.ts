import { useCallback, useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { levelsV, numberAt, RATE_HZ, TONE_HZ, type Setup } from "./simulate/numbersound";

/**
 * What the ladder sounds like: the page's tone, smooth or as the ladder's voltages hold it, and a round's first two bars as the ladder
 * plays them.
 *
 * Not `useTones`: what the ladder gives is no sine but its own steps, one voltage held until the next number, written into a buffer at
 * the device's rate. A soft low-pass follows, as behind a real converter, or the holding itself would whistle along.
 *
 * As the others: **silent until asked** (nothing is built while `on` is false), closed when turned off, **nothing stored**; where there
 * is no Web Audio, `available` is false and nothing sounds.
 */

/** A full swing, as a share of the loudest the device can play. */
const LEVEL = 0.16;
/** How long the tone lasts, how softly a sound begins and ends, s, and where the low-pass begins, Hz. */
const TONE_S = 1.4;
const EDGE_S = 0.03;
const PASS_HZ = 4000;
/** "Frère Jacques", its first two bars, each sung twice: half tones above the C under the tone, and beats. */
const TUNE: readonly (readonly [number, number])[] = [
  ...[0, 2, 4, 0, 0, 2, 4, 0].map((note) => [note, 1] as const),
  ...[4, 5, 7, 4, 5, 7].map((note, i) => [note, i % 3 === 2 ? 2 : 1] as const),
];
const BEAT_S = 0.36;
/** The C under the page's A, nine half tones lower. */
const LOW_C = -9;

export type Sound = "smooth" | "steps" | "tune";

/** The sound's pitches one after the other: hertz and seconds. */
function notesOf(sound: Sound): (readonly [number, number])[] {
  if (sound !== "tune") return [[TONE_HZ, TONE_S]];
  return TUNE.map(([note, beats]) => [TONE_HZ * 2 ** ((LOW_C + note) / 12), beats * BEAT_S]);
}

/** One pitch from `from` on in `data`, faded at both ends. The ladder's voltages are taken about the middle of all it can give. */
function write(data: Float32Array, from: number, hz: number, seconds: number, rate: number, setup: Setup | null) {
  const levels = setup ? levelsV(setup) : [];
  const middle = (Math.min(...levels) + Math.max(...levels)) / 2;
  const count = Math.min(data.length - from, Math.round(seconds * rate));
  for (let i = 0; i < count; i += 1) {
    const t = i / rate;
    const read = Math.floor(t * RATE_HZ) / RATE_HZ;
    const value = setup
      ? (2 * (levels[numberAt(setup.bits, 2 * Math.PI * hz * read)] - middle)) / setup.reference_v
      : Math.sin(2 * Math.PI * hz * t);
    data[from + i] = value * Math.min(1, t / EDGE_S, (count / rate - t) / EDGE_S);
  }
}

interface Graph {
  context: AudioContext;
  out: AudioNode;
  playing: AudioBufferSourceNode | null;
}

export function useLadderSound(on: boolean): {
  available: boolean;
  play: (setup: Setup, sound: Sound) => void;
  stop: () => void;
} {
  const graph = useRef<Graph | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const gain = context.createGain();
    gain.gain.value = LEVEL;
    const pass = context.createBiquadFilter();
    pass.type = "lowpass";
    pass.frequency.value = PASS_HZ;
    pass.connect(gain);
    gain.connect(context.destination);
    graph.current = { context, out: pass, playing: null };
    return () => {
      graph.current = null;
      void context.close();
    };
  }, [on, Context]);

  const stop = useCallback(() => {
    graph.current?.playing?.stop();
    if (graph.current) graph.current.playing = null;
  }, []);

  const play = useCallback(
    (setup: Setup, sound: Sound) => {
      const g = graph.current;
      if (!g) return;
      stop();
      const rate = g.context.sampleRate;
      const notes = notesOf(sound);
      const seconds = notes.reduce((sum, [, s]) => sum + s, 0);
      const buffer = g.context.createBuffer(1, Math.ceil(seconds * rate), rate);
      const data = buffer.getChannelData(0);
      let at = 0;
      for (const [hz, s] of notes) {
        write(data, Math.round(at * rate), hz, s, rate, sound === "smooth" ? null : setup);
        at += s;
      }
      const source = g.context.createBufferSource();
      source.buffer = buffer;
      source.connect(g.out);
      source.start();
      g.playing = source;
    },
    [stop],
  );

  return { available: Context !== null, play, stop };
}
