/**
 * What every exhibit's twin shares in how it plays, apart from the preview's
 * mode (`preview-mode.tsx`), the buttons (`play-controls.tsx` and the kit's)
 * and the frame loop (the kit's `useFrameLoop` since 0.68, which began here):
 * whether it starts moving, and who holds its clock.
 */

import { useState, type Dispatch, type SetStateAction } from "react";
import { prefersReducedMotion } from "@eifi1/ui-kit";

/**
 * Whether a twin starts moving by itself as its page opens: not for a reader
 * who asked for reduced motion, who starts it with its Run button
 * (`docs/experiments.md`: "every animation pauses, and starts paused for a
 * reader who asked for reduced motion"). Read once, as the twin mounts: it is
 * a `useState` initialiser. Where the browser cannot say, the twin moves, as
 * the exhibit does; its Pause button is there.
 *
 * Paused, a twin's main action starts it (`setRunning(true)` in the action):
 * a push, a press, a let-go, a tone, a new rate, an auto mode switched on.
 * The reader is asking to see it move, and a twin that took the press and
 * showed nothing until the Run button in the header looked broken. Actions
 * that only reset leave the clock as it is.
 */
export function startsRunning(): boolean {
  return !prefersReducedMotion(false);
}

/**
 * Who holds a twin's clock: on the page its Run/Pause button (`setRunning`),
 * in a preview the overview (`paused`), which the button never sees, since a
 * preview has none. `initially` is the page's start: `startsRunning` for a
 * twin that moves as the page opens, false for one that waits for its first
 * action (a let-go, a drop, a throw). A preview always starts in its auto
 * mode, so `initially` is never read there.
 */
export function useRunning({
  preview = false,
  paused = false,
  initially = startsRunning,
}: {
  preview?: boolean;
  paused?: boolean;
  initially?: boolean | (() => boolean);
}): { running: boolean; setRunning: Dispatch<SetStateAction<boolean>> } {
  const [runningHere, setRunning] = useState(initially);
  return { running: preview ? !paused : runningHere, setRunning };
}
