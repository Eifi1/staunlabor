import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { JUST_HEARD_DB, type CocktailFigures, type Party } from "./simulate/cocktail";

/**
 * The page's noise and its tone made audible, one channel for each ear: two seconds, again and again, the tone twice in
 * them. The noise and the tone come to the later ear as many microseconds later as the port says, the noise as alike in
 * both ears as the reader has set it. A changed setting is heard from the next two seconds on.
 *
 * The tone's level is Hirsh's: so far above the noise's level in one hertz that it is just heard, and the reader's
 * decibels from there. Whether one hears it depends on the person and the headphones all the same.
 *
 * What it does not do: colour or weaken a sound as a head would; work from loudspeakers, which both ears hear.
 *
 * As `useBothEars` of the page `locate`: **silent until asked** (nothing is built while `on` is false), closed when turned
 * off; **nothing stored**; where there is no Web Audio it does nothing and says so.
 */

/** Quiet: the noise's mean lies some 30 decibels below the loudest a device can play. */
const MASTER = 0.15;
const LOOP_S = 2;
/** The noise's and the tone's rise and fall. */
const EDGE_S = 0.03;
/** When the tone sounds, and for how long, s. */
const TONES_S = [0.45, 1.25] as const;
const TONE_S = 0.35;
/** Above this the noise is made softer and softer: white noise hisses. */
const SOFT_HZ = 2000;
/** Longer than any delay between two ears, s. */
const MARGIN_S = 0.003;

const edge = (t: number, length: number) => Math.max(0, Math.min(1, t / EDGE_S, (length - t) / EDGE_S));

/** Random noise with its high tones softened. */
function softNoise(length: number, keep: number): Float32Array {
  const out = new Float32Array(length);
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    last += keep * (2 * Math.random() - 1 - last);
    out[i] = last;
  }
  return out;
}

/** The tone's size, for the reader's level over this noise's power in one hertz at the tone's pitch. */
function toneSize(party: Party, rate: number, keep: number): number {
  const rest = 1 - keep;
  const passed = keep ** 2 / (1 - 2 * rest * Math.cos((2 * Math.PI * party.pitch_hz) / rate) + rest ** 2);
  // Numbers drawn evenly from −1 to 1 have a mean square of a third, spread over half the sampling rate.
  const perHertz = (1 / 3 / (rate / 2)) * passed;
  return Math.sqrt(2 * perHertz * 10 ** ((JUST_HEARD_DB + party.level_db) / 10));
}

/** Both ears' two seconds. */
function fill(buffer: AudioBuffer, { party, figures, both }: Heard): void {
  const rate = buffer.sampleRate;
  const margin = Math.ceil(MARGIN_S * rate);
  const keep = 1 - Math.exp((-2 * Math.PI * SOFT_HZ) / rate);
  const shared = softNoise(buffer.length + 2 * margin, keep);
  const own = softNoise(buffer.length + 2 * margin, keep);
  const size = toneSize(party, rate, keep);
  const other = Math.sqrt(1 - party.alike ** 2);
  // The left ear first, as the channels are; a positive delay is the right ear's lead.
  for (const right of both ? [false, true] : [true]) {
    const late = (us: number) => Math.max(0, right ? -us : us) * 1e-6;
    const data = buffer.getChannelData(right ? 1 : 0);
    const turned = right && party.kind === "flipped" ? -size : size;
    const from = margin - late(figures.noise_us) * rate;
    for (let i = 0; i < data.length; i += 1) {
      const t = i / rate;
      const [at, share] = [Math.floor(from + i), (from + i) % 1];
      const same = shared[at] * (1 - share) + shared[at + 1] * share;
      const noise = right ? party.alike * same + other * own[at] : same;
      const heard = t - late(figures.voice_us);
      const loud = Math.max(...TONES_S.map((start) => edge(heard - start, TONE_S)));
      data[i] = edge(t, LOOP_S) * noise + loud * turned * Math.sin(2 * Math.PI * party.pitch_hz * heard);
    }
  }
}

interface Heard {
  party: Party;
  figures: CocktailFigures;
  /** Both ears, or the right one alone. */
  both: boolean;
}

export function useCrowd(on: boolean, heard: Heard): { available: boolean } {
  const latest = useRef(heard);
  const Context = audioContextClass();
  useEffect(() => {
    latest.current = heard;
  }, [heard]);

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const master = context.createGain();
    master.gain.value = MASTER;
    master.connect(context.destination);
    let open = true;
    const play = () => {
      if (!open) return;
      const buffer = context.createBuffer(2, Math.ceil(LOOP_S * context.sampleRate), context.sampleRate);
      fill(buffer, latest.current);
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(master);
      source.onended = play;
      source.start();
    };
    play();
    return () => {
      open = false;
      void context.close();
    };
  }, [on, Context]);

  return { available: Context !== null };
}
