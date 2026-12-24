import { useCallback, useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import type { SoundKind, Tone } from "./simulate/locate";

/**
 * The click or the tone made audible, one channel for each ear, the later ear as many
 * microseconds later as the port says. The delay is worked into the samples (a sample at
 * 48 kHz is 21 µs long, twice what a listener tells at best), not rounded to a whole one.
 *
 * What it does not do: colour the sound as an outer ear would, so in headphones it sits
 * between the ears rather than out in the room; make the far ear's click softer, as the
 * model's click has a delay only; or work from loudspeakers, which both ears hear.
 *
 * As `useClapEcho`: **silent until asked** (nothing is built while `on` is false, and a
 * browser lets audio start only after a gesture, which the switch is), closed when turned
 * off; **nothing stored**; where there is no Web Audio `available` is false and `play`
 * does nothing.
 */

const MASTER = 0.25;
/** The click: a knock of 900 Hz that dies away within a few milliseconds. */
const KNOCK_HZ = 900;
const KNOCK_S = 0.0015;
/** The tone's length and its rise and fall, s. */
const TONE_S = 0.6;
const EDGE_S = 0.03;
/** On a ball no ear hears more than twice the free wave. */
const LOUDEST = 2;

/** One ear's knock `t` seconds after it arrives. */
const knock = (t: number) => (t <= 0 ? 0 : Math.exp(-t / KNOCK_S) * Math.sin(2 * Math.PI * KNOCK_HZ * t));

/** How far the tone is turned up `t` seconds after its start: no click at either end. */
const envelope = (t: number) => Math.max(0, Math.min(1, t / EDGE_S, (TONE_S - t) / EDGE_S));

export type PlayBoth = (kind: SoundKind, clickUs: number, pitchHz: number, tone: Tone) => void;

export function useBothEars(on: boolean): { available: boolean; play: PlayBoth } {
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

  const play = useCallback<PlayBoth>((kind, clickUs, pitchHz, tone) => {
    const g = graph.current;
    if (!g) return;
    const rate = g.context.sampleRate;
    const buffer = g.context.createBuffer(2, Math.ceil(TONE_S * rate), rate);
    const lead = kind === "click" ? clickUs : tone.late_us;
    const ears = [
      { late_s: Math.max(0, lead) * 1e-6, level: tone.left },
      { late_s: Math.max(0, -lead) * 1e-6, level: tone.right },
    ];
    ears.forEach(({ late_s, level }, channel) => {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < data.length; i += 1) {
        const t = i / rate;
        data[i] =
          kind === "click"
            ? knock(t - late_s)
            : (level / LOUDEST) * envelope(t) * Math.sin(2 * Math.PI * pitchHz * (t - late_s));
      }
    });
    const source = g.context.createBufferSource();
    source.buffer = buffer;
    source.connect(g.master);
    source.start();
  }, []);

  return { available: Context !== null, play };
}
