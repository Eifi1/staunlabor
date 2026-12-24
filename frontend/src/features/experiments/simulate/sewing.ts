/**
 * The sewing machine's lockstitch, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/lockstitch.py` — the machine at any turn of
 * its handwheel (needle, hook, loop, bobbin, cloth), where the two threads cross and
 * how much of each a stitch takes — held to it by `simulate.test.ts`.
 *
 * Why here: the wheel turns under the reader's hand at 60 frames a second. Closed
 * forms, no time loop. A change to the model is made in Python first.
 */

export const HOOK_TURNS = 2;
export const CATCH = 200 / 360;
export const TIGHTEN = 35 / 360;
export const FEED = 25 / 360;
export const HOLE = 1.7;
export const BLOCKED = 0.47;
export const DRAWN = 114.3;
export const REACH = 0.5;
export const STITCH = [1, 5] as const;
export const CLOTH = [0.2, 6] as const;
export const PULL = [0.25, 1.75] as const;
export const RATE = [100, 6000] as const;
export const BOBBIN = [10, 100] as const;
export const MOST_TURNS = 100_000;

/** The engine's `Seam`: stitch and cloth in mm, the pull against the bobbin's, stitches a
 *  minute, the bobbin's thread in m, and whether the bobbin lies loose. */
export interface Seam {
  stitch: number;
  cloth: number;
  pull: number;
  rate: number;
  bobbin: number;
  loose: boolean;
}

/** The engine's `Moment`. */
export interface Moment {
  needle: number;
  hook: number;
  holds: boolean;
  out: number;
  through: number;
  tight: number;
  passed: number;
  fed: number;
}

/** The engine's `SeamFigures`. */
export interface SeamFigures {
  depth: number;
  needle_thread: number;
  bobbin_thread: number;
  ratio: number;
  passes: number;
  seam: number;
  stitches: number;
  hook_turn: number;
  eye_speed: number;
}

function within(what: string, value: number, [lowest, highest]: readonly [number, number]): void {
  if (!(lowest <= value && value <= highest)) throw new Error(`${what} lies between ${lowest} and ${highest}`);
}

/** The engine's `Seam.__post_init__`: the same bounds, the same refusals. */
function checkSeam(s: Seam): void {
  within("the stitch", s.stitch, STITCH);
  within("the cloth", s.cloth, CLOTH);
  within("the pull", s.pull, PULL);
  within("the stitches a minute", s.rate, RATE);
  within("the bobbin's thread", s.bobbin, BOBBIN);
}

/** How deep the threads cross, 0 at the cloth's top and 1 at its underside. */
export function crossing(pull: number): number {
  return Math.min(1, Math.max(0, 0.5 - (pull - 1) / (2 * REACH)));
}

function drawnOut(hook: number): number {
  const far = Math.sqrt(1 + HOLE ** 2 - 2 * HOLE * Math.cos(2 * Math.PI * hook));
  return (far - (HOLE - 1)) / 2;
}

/** Where the line from the needle's hole to the hook meets the case's rim again, as an angle
 *  clockwise from its top; null while it passes beside the case. */
export function otherEnd(hook: number): number | null {
  const at = 2 * Math.PI * hook;
  const touch = Math.acos(1 / HOLE);
  if (at <= touch || at >= 2 * Math.PI - touch) return null;
  return 2 * Math.atan((HOLE - 1) / (HOLE + 1) / Math.tan(at / 2));
}

function goneThrough(hook: number): number {
  const at = 2 * Math.PI * hook;
  const other = otherEnd(hook);
  if (other === null) return at < Math.PI ? 0 : 1;
  return (at - other - Math.sin(at - other)) / (2 * Math.PI);
}

/** The machine after `turns` of the handwheel from the needle's top. */
export function moment(turns: number, loose: boolean): Moment {
  if (!(turns >= 0 && turns <= MOST_TURNS)) throw new Error("the handwheel's turns are naught or more");
  const now = loose ? turns : Math.min(turns, CATCH + BLOCKED / HOOK_TURNS);
  const needle = (1 + Math.cos(2 * Math.PI * now)) / 2;
  const begun = Math.floor(now - CATCH);
  const since = now - CATCH - begun;
  const hook = (HOOK_TURNS * since) % 1;
  if (begun < 0) return { needle, hook, holds: false, out: 0, through: 0, tight: 0, passed: 0, fed: 0 };
  const round = 1 / HOOK_TURNS;
  if (since < round) {
    const [out, through] = [drawnOut(hook), goneThrough(hook)];
    return { needle, hook, holds: true, out, through, tight: 0, passed: begun, fed: begun };
  }
  const tight = Math.min(1, (since - round) / TIGHTEN);
  const moved = Math.min(1, Math.max(0, (since - round - TIGHTEN) / FEED));
  return { needle, hook, holds: false, out: 0, through: 1, tight, passed: begun + 1, fed: begun + moved };
}

/** The page's numbers for `s`. */
export function figures(s: Seam): SeamFigures {
  checkSeam(s);
  const depth = crossing(s.pull) * s.cloth;
  const upper = s.stitch + 2 * depth;
  const lower = s.stitch + 2 * (s.cloth - depth);
  const stitches = (1000 * s.bobbin) / lower;
  return {
    depth,
    needle_thread: upper,
    bobbin_thread: lower,
    ratio: (upper + lower) / s.stitch,
    passes: DRAWN / upper,
    seam: (stitches * s.stitch) / 1000,
    stitches,
    hook_turn: 60_000 / (HOOK_TURNS * s.rate),
    eye_speed: (((2 * DRAWN) / 1000) * s.rate) / 60,
  };
}
