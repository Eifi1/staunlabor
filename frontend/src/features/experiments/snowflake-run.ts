/**
 * The flake as the page keeps it: one `Crystal` of the port, taken on by the clock and the
 * buttons, and what is shown of it after each go (`useFlake`).
 *
 * Apart from `snowflake-page.tsx` since the preview grows its flakes with it too. The crystal is
 * changed in place, thousands of cells a go, so it stays in a ref and the drawings get a copy.
 */

import { useRef, useState } from "react";
import { Crystal, ICE, type Air, type Look } from "./simulate/snowflake";

/** One go: until so many cells more are ice, or so many steps; dry air has no vapour to spread, so a
 *  step costs next to nothing and a ring may take two thousand. */
const MORE_ICE = 12;
const MOST_STEPS = 60;
const MOST_DRY_STEPS = 2000;

/** The flake after its latest go. */
export interface FlakeShown {
  air: Air;
  seed: number;
  width: number;
  half: number;
  kind: Uint8Array;
  vapour: Float64Array;
  /** The cells that froze in the last go. */
  fresh: readonly number[];
  look: Look;
  done: boolean;
  /** Steps, how far the longest arm and the ice between two arms reach then, a go each, in cells. */
  trace: readonly (readonly [number, number, number])[];
}

interface Run {
  flake: Crystal;
  air: Air;
  seed: number;
  trace: [number, number, number][];
}

const started = (air: Air, seed: number): Run => ({ flake: new Crystal(air, seed), air, seed, trace: [[0, 0, 0]] });

function shownOf({ flake, air, seed, trace }: Run, before?: Uint8Array): FlakeShown {
  const fresh: number[] = [];
  if (before) flake.kind.forEach((kind, i) => kind === ICE && before[i] !== ICE && fresh.push(i));
  return {
    air,
    seed,
    width: flake.width,
    half: flake.half,
    kind: new Uint8Array(flake.kind),
    vapour: new Float64Array(flake.vapour),
    fresh,
    look: flake.look(),
    done: flake.done,
    trace: [...trace],
  };
}

/** So many steps noted. */
function note({ flake, trace }: Run): void {
  const { steps, arms, hollows } = flake.look();
  if (steps > trace[trace.length - 1][0]) trace.push([steps, Math.max(...arms), Math.max(...hollows)]);
}

function go(run: Run): void {
  const { flake } = run;
  const enough = flake.ice + MORE_ICE;
  const most = flake.dry ? MOST_DRY_STEPS : MOST_STEPS;
  for (let n = 0; n < most && flake.ice < enough && flake.step(); n++);
  note(run);
}

export interface FlakeRun {
  shown: FlakeShown;
  /** So many goes, shown once. */
  advance: (goes?: number) => void;
  /** Another amount from outside the plane, for the flake as it stands. */
  add: (added: number) => void;
  /** A new grain of ice in this air, taken on by so many steps. */
  begin: (air: Air, seed: number, steps?: number) => void;
}

export function useFlake(air: Air, seed: number): FlakeRun {
  const run = useRef<Run | null>(null);
  const [shown, setShown] = useState(() => shownOf(started(air, seed)));
  const current = () => (run.current ??= started(air, seed));
  return {
    shown,
    advance: (goes = 1) => {
      const now = current();
      const before = new Uint8Array(now.flake.kind);
      for (let n = 0; n < goes && !now.flake.done; n++) go(now);
      setShown(shownOf(now, before));
    },
    add: (added) => {
      const now = current();
      now.flake.add(added);
      now.air = { ...now.air, added };
      setShown(shownOf(now));
    },
    begin: (next, draw, steps = 0) => {
      const fresh = started(next, draw);
      run.current = fresh;
      while (fresh.flake.steps < steps && fresh.flake.step()) if (fresh.flake.steps % 10 === 0) note(fresh);
      note(fresh);
      setShown(shownOf(fresh));
    },
  };
}
