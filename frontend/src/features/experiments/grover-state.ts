/**
 * What the page of Grover's search shares between its play and its drawings: how a chance is written, and the run's
 * clock (`useRounds`), which counts half rounds.
 *
 * With few boxes a half round can be watched: the bars move for the first part of it and then rest. With many it
 * takes hundreds of rounds, and the clock runs as fast as brings the first crest in some seconds; then whole rounds
 * are shown only, or the full box's bar would flicker up and down.
 */

import { useState } from "react";
import { useFrameLoop } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import { startsRunning, useRunning } from "./play";

/** Digits for a chance: as many as it needs to be neither naught nor a hundred when it is not. */
export function percentDigits(share: number): number {
  const off = Math.min(share, 1 - share);
  return off < 1e-8 ? 0 : off < 5e-4 ? 5 : off < 0.01 ? 2 : 1;
}

export const percent = (share: number, locale: string) => formatNumber(100 * share, percentDigits(share), locale);

/** Half rounds a second that can be watched, seconds to the first crest where there are too many of them, and the
 *  speed from which on whole rounds are shown only. */
const SLOW = 1.6;
const TO_CREST_S = 8;
const FAST = 6;
/** The part of a half round in which the bars move; for the rest they stand. */
const MOVING = 0.6;
/** The overview's loop: to the first crest, and there for so many half rounds' time. */
const PREVIEW_REST = 4;

interface Rounds {
  /** Half rounds done, and the one the drawing comes from with its share of the way to the next. */
  half: number;
  from: number;
  share: number;
  running: boolean;
  /** Whether it goes too fast for its words to be read. */
  fast: boolean;
  /** Runs or pauses, from a half round if one is given. */
  run: (on: boolean, start?: number) => void;
  /** Goes to a half round, or for a reader who asked for reduced motion stands there at once. */
  goTo: (half: number, start?: number) => void;
  /** Stands at a half round, nothing moving. */
  stand: (half: number) => void;
}

export function useRounds({
  best,
  most,
  preview,
  paused,
}: {
  /** The first crest's round and the last half round. */
  best: number;
  most: number;
  preview: boolean;
  paused: boolean;
}): Rounds {
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  const [goal, setGoal] = useState<number | null>(null);
  // The last round before a goal is always slow enough to be watched.
  const close = goal !== null && goal - clock <= 2;
  const rate = close ? SLOW : Math.max(SLOW, (2 * best) / TO_CREST_S);
  const moving = running || goal !== null;
  const fast = moving && rate > FAST;

  useFrameLoop(moving, (dt) => {
    if (preview) {
      const next = clock + dt * SLOW;
      setClock(next > 2 * best + PREVIEW_REST ? 0 : next);
      return;
    }
    const end = goal ?? most;
    const next = Math.min(end, clock + dt * rate);
    setClock(next);
    if (next < end) return;
    setGoal(null);
    setRunning(false);
  });

  const shown = preview ? Math.min(clock, 2 * best) : fast ? 2 * Math.floor(clock / 2) : clock;
  const from = Math.floor(shown);
  const half = Math.min(most, Math.floor(shown + 1 - MOVING));
  const stand = (at: number) => {
    setRunning(false);
    setGoal(null);
    setClock(at);
  };
  return {
    half,
    from,
    share: Math.min(1, (shown - from) / MOVING),
    running: running && goal === null,
    fast,
    run: (on, start = half) => {
      stand(on && start >= most ? 0 : start);
      setRunning(on);
    },
    goTo: (at, start = half) => {
      stand(startsRunning() ? start : at);
      if (startsRunning() && start !== at) setGoal(at);
    },
    stand,
  };
}
