import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { beat, height, PIECE_S, PIECES, READ_HZ, type Broadcast } from "./simulate/fmradio";

/**
 * What one of the two receivers reads, made audible: the port's own readings, piece after piece of the tune and round again.
 * Each piece is worked out as the one before the last begins, so a changed setting is heard after a second or so.
 *
 * What it does not do: raise or lower any tone, as real receivers do. The loudness is the page's: a full tone is a fifth of the
 * loudest a device can play, and what is read beyond twice that is cut.
 *
 * As the others: **silent until asked** (nothing is built while `on` is false), closed when turned off; **nothing stored**; where
 * there is no Web Audio it does nothing and says so.
 */

const MASTER = 0.2;
const CUT = 2;
/** The first piece begins so long after the switch, s. */
const LEAD_S = 0.1;

export type Way = "height" | "beat";
const READERS = { height, beat };

export function useReceiver(on: boolean, broadcast: Broadcast, way: Way): { available: boolean } {
  const latest = useRef({ broadcast, way });
  const Context = audioContextClass();
  useEffect(() => {
    latest.current = { broadcast, way };
  }, [broadcast, way]);

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const master = context.createGain();
    master.gain.value = MASTER;
    master.connect(context.destination);
    let open = true;
    let piece = 0;
    let next = context.currentTime + LEAD_S;
    const queue = () => {
      if (!open) return;
      const { out } = READERS[latest.current.way](latest.current.broadcast, piece);
      const buffer = context.createBuffer(1, out.length, READ_HZ);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.max(-CUT, Math.min(CUT, out[i]));
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(master);
      source.onended = queue;
      // A busy device may come late: then the tune waits for it.
      next = Math.max(next, context.currentTime);
      source.start(next);
      next += PIECE_S;
      piece = (piece + 1) % PIECES;
    };
    queue();
    queue();
    return () => {
      open = false;
      void context.close();
    };
  }, [on, Context]);

  return { available: Context !== null };
}
