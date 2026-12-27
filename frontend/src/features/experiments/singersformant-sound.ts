/**
 * The page's voice and orchestra made audible: a noise shaped as the orchestra's average spectrum, without a pause, and over it
 * the vowel, two seconds sung and one second silent, so that one hears whether anything is missing.
 *
 * The noise is many tones at random pitches, the same number and the same strength in every third of an octave, then each
 * third turned down to the orchestra's line there: an octave's third is about as wide as the ear's own bands above some 500 Hz.
 * As `useGapSound`: **silent until asked**, closed when turned off, nothing stored; where there is no Web Audio `available` is
 * false. How loud it comes out the page cannot know: only the levels against each other are right.
 */

import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { ORCHESTRA_DB, orchestraLineDb, partials, VOICE_DB, type Setup } from "./simulate/singersformant";

/** The effective value of a level of 100 dB, the loudest of both sliders: all together stays under full level. */
const LOUDEST = 0.05;
/** The rounds, s: the voice sounds, then rests; the noise repeats with them. */
const ROUND_S = 3;
const SUNG_S = 2;
/** How the voice begins and ends, s, and how fast a moved slider is followed. */
const EDGE_S = 0.08;
const FOLLOW_S = 0.03;
/** The noise's thirds of an octave, from 100 Hz to 5 kHz, and the tones in each. */
const THIRDS = 17;
const EACH = 12;

const sizeOf = (db: number, top: number) => LOUDEST * 10 ** ((db - top) / 20);

/** Adds `size·sin(2π·hz·t + phase)` to `out`. */
function addTone(out: Float32Array, rate: number, hz: number, size: number, phase: number): void {
  const turn = (2 * Math.PI * hz) / rate;
  const twice = 2 * Math.cos(turn);
  let [before, now] = [Math.sin(phase - turn), Math.sin(phase)];
  for (let i = 0; i < out.length; i += 1) {
    out[i] += size * now;
    [before, now] = [now, twice * now - before];
  }
}

/** The orchestra's place, at its slider's top: every tone goes whole turns in a round, so the round has no seam. */
function noiseBuffer(context: AudioContext): AudioBuffer {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, ROUND_S * rate, rate);
  const data = buffer.getChannelData(0);
  for (let third = 0; third < THIRDS; third += 1) {
    for (let k = 0; k < EACH; k += 1) {
      const hz = Math.round(ROUND_S * 100 * 2 ** ((third + Math.random()) / 3)) / ROUND_S;
      const size = sizeOf(orchestraLineDb(ORCHESTRA_DB[1], hz), ORCHESTRA_DB[1]) * Math.sqrt(2 / EACH);
      addTone(data, rate, hz, size, 2 * Math.PI * Math.random());
    }
  }
  return buffer;
}

/** One round of the voice at its slider's top. */
function voiceBuffer(context: AudioContext, setup: Setup): AudioBuffer {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, ROUND_S * rate, rate);
  const data = buffer.getChannelData(0);
  const sung = data.subarray(0, SUNG_S * rate);
  for (const p of partials({ ...setup, voice_db: VOICE_DB[1] })) {
    addTone(sung, rate, p.hz, Math.SQRT2 * sizeOf(p.level_db, VOICE_DB[1]), 0);
  }
  for (let i = 0; i < sung.length; i += 1) {
    sung[i] *= Math.min(1, i / (EDGE_S * rate), (sung.length - i) / (EDGE_S * rate));
  }
  return buffer;
}

interface Graph {
  context: AudioContext;
  voice: GainNode;
  noise: GainNode;
}

/** Plays the orchestra's noise and the voice of `setup` while `on`. */
export function useStageSound(on: boolean, setup: Setup): { available: boolean } {
  const graph = useRef<Graph | null>(null);
  const Context = audioContextClass();
  const { voice_db, orchestra_db, pitch_hz, centre_hz, span_hz } = setup;

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const voice = context.createGain();
    const noise = context.createGain();
    for (const gain of [voice, noise]) {
      gain.gain.value = 0;
      gain.connect(context.destination);
    }
    const source = context.createBufferSource();
    source.buffer = noiseBuffer(context);
    source.loop = true;
    source.connect(noise);
    source.start();
    graph.current = { context, voice, noise };
    return () => {
      graph.current = null;
      void context.close();
    };
  }, [on, Context]);

  // After the graph's effect, so that the levels are set as soon as there is one.
  useEffect(() => {
    if (!on || !graph.current) return;
    const { context, voice, noise } = graph.current;
    voice.gain.setTargetAtTime(10 ** ((voice_db - VOICE_DB[1]) / 20), context.currentTime, FOLLOW_S);
    noise.gain.setTargetAtTime(10 ** ((orchestra_db - ORCHESTRA_DB[1]) / 20), context.currentTime, FOLLOW_S);
  }, [on, voice_db, orchestra_db]);

  // Another note or other resonances: the old voice fades out, the new one goes on at the same place in the round.
  useEffect(() => {
    if (!on || !graph.current) return;
    const { context, voice } = graph.current;
    const source = context.createBufferSource();
    source.buffer = voiceBuffer(context, {
      voice_db: VOICE_DB[1],
      orchestra_db: ORCHESTRA_DB[1],
      pitch_hz,
      centre_hz,
      span_hz,
    });
    source.loop = true;
    const fade = context.createGain();
    fade.gain.setValueAtTime(0, context.currentTime);
    fade.gain.linearRampToValueAtTime(1, context.currentTime + FOLLOW_S);
    source.connect(fade);
    fade.connect(voice);
    source.start(0, context.currentTime % ROUND_S);
    return () => {
      if (context.state === "closed") return;
      fade.gain.setTargetAtTime(0, context.currentTime, FOLLOW_S / 3);
      source.stop(context.currentTime + 2 * FOLLOW_S);
    };
  }, [on, pitch_hz, centre_hz, span_hz]);

  return { available: Context !== null };
}
