/**
 * One showing on the page "One flash, two beeps": a second's rest, then the disc lights for one picture at each flash
 * while the beeps, laid out beforehand, sound.
 *
 * The disc is switched on its element, not through React's state: a flash lasts a single picture, and a render that
 * came a picture late would swallow it. At most two flashes a showing, and the rest before each keeps more than a
 * second between one showing's flashes and the next's, however fast one presses: never three in a second (WCAG 2.3.1).
 */

import { useCallback, useRef, useState } from "react";
import { useFrameLoop } from "@eifi1/ui-kit";
import { onsets } from "./simulate/soundflash";

/** The rest before the first flash and after the last flash or beep, ms. */
const LEAD_MS = 1000;
const REST_MS = 400;
/** Lit for at least so long, ms: one picture at 60 a second, two at 120. */
const LIT_MS = 12;

/** What is shown: how many flashes and beeps, and how long after the first flash the first beep comes, ms. */
export interface Shown {
  flashes: number;
  beeps: number;
  delay_ms: number;
}

interface Showing {
  shown: Shown;
  /** The first flash's moment on the frames' clock. */
  zero: number | null;
  /** How many flashes have begun, and since when the disc is lit. */
  begun: number;
  litAt: number | null;
  then: () => void;
}

export function useShow(beep: (inMs: readonly number[]) => void, hush: () => void) {
  const [on, setOn] = useState(false);
  const disc = useRef<SVGCircleElement>(null);
  const showing = useRef<Showing | null>(null);
  const light = (lit: boolean) => disc.current?.setAttribute("opacity", lit ? "1" : "0");

  useFrameLoop(on, (_dt, now) => {
    const s = showing.current;
    if (!s) return;
    const beeps = onsets(s.shown.beeps, s.shown.delay_ms);
    if (s.zero === null) {
      s.zero = now + LEAD_MS;
      beep(beeps.map((ms) => LEAD_MS + ms));
    }
    const into = now - s.zero;
    const flashes = onsets(s.shown.flashes, 0);
    if (s.litAt !== null) {
      if (now - s.litAt >= LIT_MS) {
        light(false);
        s.litAt = null;
      }
    } else if (s.begun < flashes.length && into >= flashes[s.begun]) {
      light(true);
      s.litAt = now;
      s.begun += 1;
    } else if (s.begun === flashes.length && into > Math.max(...flashes, ...beeps) + REST_MS) {
      showing.current = null;
      setOn(false);
      s.then();
    }
  });

  const show = useCallback((shown: Shown, then: () => void) => {
    showing.current = { shown, zero: null, begun: 0, litAt: null, then };
    setOn(true);
  }, []);

  const stop = useCallback(() => {
    showing.current = null;
    disc.current?.setAttribute("opacity", "0");
    hush();
    setOn(false);
  }, [hush]);

  return { on, disc, show, stop };
}
