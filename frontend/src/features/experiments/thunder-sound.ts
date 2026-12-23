import { useEffect, useRef, type RefObject } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { soundMs, type Channel } from "./simulate/thunder";

/**
 * The thunder made audible: one short N-shaped pressure wave for every source
 * of the channel that is heard, at the moment the port says it arrives and as
 * strong as its distance leaves it; nothing else, no recording and no noise.
 *
 * What it does not do: dull the sound of a far flash (the air swallows the
 * high tones, the model does not), or say how loud it is: each thunder is
 * brought to the same peak, so a far one is not lost and a near one does not
 * startle.
 *
 * As `useClapEcho`: **silent until asked** (nothing is built while `on` is
 * false, and a browser lets audio start only after a gesture, which the switch
 * is), closed when turned off; **nothing stored**; where there is no Web Audio
 * `available` is false.
 */

/** The peak at full level: thunder in a room, not at the window. */
const MASTER = 0.6;
/** One wave's length, s: Glassner's "approximately 5 ms". */
const WAVE_S = 0.005;
/** A quiet end, so that the last wave is not cut. */
const TAIL_S = 0.05;

/** The thunder from its first sound on, and when that comes. */
function thunderOf(context: AudioContext, channel: Channel): { buffer: AudioBuffer; firstS: number } | null {
  const c = soundMs();
  const arrivals = channel.pearls.filter((p) => p.heard).map((p) => ({ at: p.r_m / c, level: 1000 / p.r_m }));
  if (arrivals.length === 0) return null;
  let firstS = Infinity;
  let lastS = 0;
  for (const { at } of arrivals) {
    firstS = Math.min(firstS, at);
    lastS = Math.max(lastS, at);
  }
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil((lastS - firstS + WAVE_S + TAIL_S) * rate), rate);
  const data = buffer.getChannelData(0);
  const wave = Math.round(WAVE_S * rate);
  for (const { at, level } of arrivals) {
    const start = Math.round((at - firstS) * rate);
    for (let i = 0; i < wave; i += 1) data[start + i] += level * (1 - (2 * i) / (wave - 1));
  }
  let peak = 0;
  for (const value of data) peak = Math.max(peak, Math.abs(value));
  for (let i = 0; i < data.length; i += 1) data[i] /= peak;
  return { buffer, firstS };
}

/** Plays `channel`'s thunder while `playing`, in step with the page's clock (`clockS`, s since the flash). */
export function useThunderSound(
  on: boolean,
  playing: boolean,
  channel: Channel,
  clockS: RefObject<number>,
): { available: boolean } {
  const graph = useRef<{ context: AudioContext; master: GainNode } | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const master = context.createGain();
    master.gain.value = MASTER;
    master.connect(context.destination);
    graph.current = { context, master };
    return () => {
      graph.current = null;
      void context.close();
    };
  }, [on, Context]);

  // After the graph's effect, so that the sound switched on in mid-thunder starts at once.
  useEffect(() => {
    const g = graph.current;
    if (!on || !playing || !g) return;
    const thunder = thunderOf(g.context, channel);
    if (!thunder) return;
    const source = g.context.createBufferSource();
    source.buffer = thunder.buffer;
    source.connect(g.master);
    const ahead = thunder.firstS - clockS.current;
    source.start(g.context.currentTime + Math.max(0, ahead), Math.max(0, -ahead));
    return () => source.stop();
  }, [on, playing, channel, clockS]);

  return { available: Context !== null };
}
