/**
 * The crack in the ice as a sound, at real speed: the falling whistle, the tone that stands, the bang through the air. One
 * buffer, made sample by sample from the port (`simulate/lakeice.ts`). How loud each part is, the model does not say: the
 * whistle is even, the standing tone dies away, both choices.
 *
 * Silent until asked, by the rules of `useTones`: no audio graph while `on` is false, the context closed when it is
 * turned off, nothing stored and nothing sent.
 */

import { useCallback, useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { figures, whistle, type Crack } from "./simulate/lakeice";

const MASTER = 0.3;
/** Points of the whistle between which the pitch runs straight. */
const POINTS = 96;
/** The ends rounded so that they do not click, s. */
const EDGE_S = 0.004;
/** How much of the standing tone is left when the bang arrives. */
const LEFT = 0.25;
/** The bang: a few low tones together that die away at once. */
const BANG_S = 0.06;
const BANG_FADE_S = 0.012;
const BANG_HZ = [130, 310, 570, 890];

/** From the first tone's arrival to the bang's end. */
function samples(crack: Crack, rate: number): Float32Array<ArrayBuffer> {
  const f = figures(crack);
  const points = Array.from({ length: POINTS + 1 }, (_, i) => whistle(crack, i / POINTS));
  const bang = Math.round((f.air_s - f.top_s) * rate);
  const out = new Float32Array(bang + Math.round(BANG_S * rate));
  let turns = 0;
  let at = 0;
  for (let i = 0; i < bang; i++) {
    const t = f.top_s + i / rate;
    while (at < POINTS - 1 && points[at + 1][1] < t) at++;
    const [[hz0, t0], [hz1, t1]] = [points[at], points[at + 1]];
    const hz = t >= f.tone_s ? f.tone_hz : hz0 + ((hz1 - hz0) * (t - t0)) / (t1 - t0);
    turns += hz / rate;
    const stood = Math.max(0, (t - f.tone_s) / f.steady_s);
    const edge = Math.min(1, i / (EDGE_S * rate), (bang - i) / (EDGE_S * rate));
    out[i] = edge * LEFT ** stood * Math.sin(2 * Math.PI * turns);
  }
  for (let i = bang; i < out.length; i++) {
    const t = (i - bang) / rate;
    const sum = BANG_HZ.reduce((all, hz) => all + Math.sin(2 * Math.PI * hz * t), 0);
    out[i] = (sum / BANG_HZ.length) * Math.exp(-t / BANG_FADE_S);
  }
  return out;
}

export function useIceSound(on: boolean): { available: boolean; play: (crack: Crack) => void } {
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

  const play = useCallback((crack: Crack) => {
    const g = graph.current;
    if (!g) return;
    // A second press begins anew, not on top of the first.
    g.source?.stop();
    const data = samples(crack, g.context.sampleRate);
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
