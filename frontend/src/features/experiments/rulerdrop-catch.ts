/**
 * The visitor's five tries on the page "Catch the ruler": the wait, the fall and the press, as a hook.
 *
 * Apart from the page (the size limits, Marcel, 2026-12-11) and from `rulerdrop-run.tsx`, since the model's card marks the
 * visitor's middle time too. The times stay in this hook's memory: nothing is stored and nothing is sent.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { EARLIEST_MS, STICK_MM, TRIES, fallenMm, outcome, waitMs, type Outcome } from "./simulate/rulerdrop";

/** How long the button rests after a try, ms: the finger is still on it, and a second tap must not begin the next. */
const REST_MS = 600;
/** The first run's draws; every later run takes the next seed. */
const FIRST_SEED = 2001;

/** Five tries: what is going on, the times so far (`null`: the stick fell through), and what became of the last press. */
export interface Run {
  seed: number;
  phase: "idle" | "wait" | "fall" | "rest" | "ready" | "done";
  times: (number | null)[];
  /** Presses before the stick fell, or so soon after that they were begun before. */
  early: number;
  last: "caught" | "early" | "through" | null;
}

/** What the page's two cards know of the run. */
export interface Catching {
  run: Run;
  /** How long the stick has been falling, ms; `null` while it is held. */
  falling: number | null;
  /** The five tries together, once they are done. */
  found: Outcome | null;
  begin: () => void;
  grab: () => void;
  reset: () => void;
}

const IDLE: Run = { seed: FIRST_SEED, phase: "idle", times: [], early: 0, last: null };

/** Which try it is, those begun too early counted: each has a wait of its own. */
const attemptOf = (run: Run) => run.times.length + run.early;

/** The run after the fingers closed `ms` after the stick was seen to fall (`null`: it was still held). */
function closed(run: Run, ms: number | null): Run {
  if (run.phase !== "wait" && run.phase !== "fall") return run;
  if (ms === null || ms < EARLIEST_MS) return { ...run, phase: "rest", early: run.early + 1, last: "early" };
  const through = fallenMm(ms) >= STICK_MM;
  return { ...run, phase: "rest", times: [...run.times, through ? null : ms], last: through ? "through" : "caught" };
}

/** The next try, or the first one of a new run. */
function begun(run: Run): Run {
  if (run.phase === "done") return { ...IDLE, seed: run.seed + 1, phase: "wait" };
  return run.phase === "idle" || run.phase === "ready" ? { ...run, phase: "wait", last: null } : run;
}

export function useCatching(): Catching {
  const [run, setRun] = useState<Run>(IDLE);
  const [fallen, setFallen] = useState({ which: "", ms: 0 });
  const startedAt = useRef<number | null>(null);
  const { phase, seed } = run;
  const attempt = attemptOf(run);
  // Which fall a time belongs to: a new run counts its tries from naught again.
  const which = `${seed}-${attempt}`;

  useEffect(() => {
    if (phase !== "wait") return;
    const falls = window.setTimeout(
      () => setRun((r) => (r.phase === "wait" ? { ...r, phase: "fall" } : r)),
      waitMs(seed, attempt),
    );
    return () => window.clearTimeout(falls);
  }, [phase, seed, attempt]);

  // The clock starts with the first frame that shows the hand open, not with the state's change.
  useEffect(() => {
    if (phase !== "fall") return;
    let frame = 0;
    const step = () => {
      const now = performance.now();
      startedAt.current ??= now;
      const ms = now - startedAt.current;
      if (fallenMm(ms) >= STICK_MM) {
        setRun((r) => closed(r, ms));
        return;
      }
      setFallen({ which, ms });
      frame = window.requestAnimationFrame(step);
    };
    frame = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(frame);
      startedAt.current = null;
    };
  }, [phase, which]);

  useEffect(() => {
    if (phase !== "rest") return;
    const over = window.setTimeout(
      () => setRun((r) => (r.phase === "rest" ? { ...r, phase: r.times.length === TRIES ? "done" : "ready" } : r)),
      REST_MS,
    );
    return () => window.clearTimeout(over);
  }, [phase]);

  const grab = useCallback(() => {
    const ms = startedAt.current === null ? null : performance.now() - startedAt.current;
    setRun((r) => closed(r, ms));
  }, []);

  // The space bar catches as it goes down; a button of its own would wait until it comes up.
  const busy = phase === "wait" || phase === "fall" || phase === "rest";
  useEffect(() => {
    if (!busy) return;
    const down = (event: KeyboardEvent) => {
      if (event.code !== "Space") return;
      event.preventDefault();
      if (!event.repeat) grab();
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [busy, grab]);

  return {
    run,
    falling: phase === "fall" && fallen.which === which ? fallen.ms : null,
    found: phase === "done" ? outcome(run.times) : null,
    begin: () => setRun(begun),
    grab,
    reset: () => setRun((r) => ({ ...IDLE, seed: r.seed + 1 })),
  };
}
