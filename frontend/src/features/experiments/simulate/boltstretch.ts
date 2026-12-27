/**
 * The bolt under the long spanner, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/bolt_preload.py` — what the
 * bolt presses with, what it bears, when the load opens the joint and the window of torques between — held to it by `simulate.test.ts`.
 *
 * Why here: every slider changes the drawing at once. Closed forms, no time loop. The page's start comes with the defaults. A change to
 * the model is made in Python first.
 */

const GRAVITY = 9.81;
/** ISO metric coarse threads: the nominal diameter and its pitch, mm. */
export const PITCH_MM = { 6: 1, 8: 1.25, 10: 1.5, 12: 1.75 } as const;
/** The property classes: the stress at which the bolt stretches for good, and at which it snaps, MPa. */
export const GRADES = { "4.6": [240, 400], "8.8": [640, 800], "10.9": [900, 1000] } as const;
const FLANK_DEG = 30;
const NUT_ARM = 0.625;
const STRESS_DEPTH = 0.9382;
/** The clamped plates are this many times as stiff as the bolt. */
export const STIFFER = 5;
const GRIP_MM = 40;
const STEEL_MPA = 210_000;

export const FRICTION: readonly [number, number] = [0.08, 0.3];
export const HAND_N: readonly [number, number] = [10, 400];
export const SPANNER_CM: readonly [number, number] = [10, 100];
export const LOAD_KN: readonly [number, number] = [0, 30];

export type Size = keyof typeof PITCH_MM;
export type Grade = keyof typeof GRADES;
/** What becomes of the joint; `none`: no torque is right, `weak`: the load alone is too much for the bolt. */
export type Verdict = "holds" | "opens" | "gives" | "snaps" | "none" | "weak";

/** The engine's `Setup`: the bolt's size and class, the friction, the hand's pull, the spanner's length and the load. */
export interface Setup {
  size: Size;
  grade: Grade;
  friction: number;
  hand_n: number;
  spanner_cm: number;
  load_kn: number;
}

/** The engine's `BoltFigures`. */
export interface BoltFigures {
  torque_nm: number;
  share: number;
  clamp_kn: number;
  clamp_t: number;
  stretch_mm: number;
  bolt_kn: number;
  joint_kn: number;
  open_kn: number;
  used: number;
  least_nm: number;
  give_nm: number;
  snap_nm: number;
  bare_snap_nm: number;
  verdict: Verdict;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!(setup.size in PITCH_MM)) throw new Error("the bolt is an M6, M8, M10 or M12");
  if (!(setup.grade in GRADES)) throw new Error("the class is 4.6, 8.8 or 10.9");
  const bounds: [number, readonly [number, number], string][] = [
    [setup.friction, FRICTION, "the friction is 0.08 to 0.3"],
    [setup.hand_n, HAND_N, "the hand pulls with 10 to 400 N"],
    [setup.spanner_cm, SPANNER_CM, "the spanner is 10 to 100 cm long"],
    [setup.load_kn, LOAD_KN, "the load is 0 to 30 kN"],
  ];
  for (const [value, [low, high], message] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(message);
  }
}

/** The clamping force, N, at which pull and twist together reach a stress, MPa, with the load, N, on the joint; naught if the load alone does. */
function limitN(stress: number, area: number, twist: number, load: number): number {
  const bears = stress * area;
  if (load >= bears) return 0;
  const share = 1 / (1 + STIFFER);
  // The joint is still open there: the bolt carries the whole load, and only the twist grows.
  const open = Math.sqrt(bears ** 2 - load ** 2) / twist;
  if (open <= (1 - share) * load) return open;
  // It is closed: (F + share·load)² + (twist·F)² = bears².
  const a = 1 + twist ** 2;
  const halfB = share * load;
  const c = (share * load) ** 2 - bears ** 2;
  return (Math.sqrt(halfB ** 2 - a * c) - halfB) / a;
}

/** What becomes of the joint: snapped, a bolt too weak for the load, stretched for good, no torque right, opened, or held. */
function verdictOf(torque: number, least: number, give: number, snap: number): Verdict {
  if (snap > 0 && torque >= snap) return "snaps";
  if (give === 0) return "weak";
  if (torque >= give) return "gives";
  if (least >= give) return "none";
  return torque < least ? "opens" : "holds";
}

/** The page's numbers for one bolt, one spanner and one load. */
export function figures(setup: Setup): BoltFigures {
  checkSetup(setup);
  const pitch = PITCH_MM[setup.size];
  const [yields, breaks] = GRADES[setup.grade];
  const middle = setup.size - ((3 * Math.sqrt(3)) / 8) * pitch;
  const core = setup.size - STRESS_DEPTH * pitch;
  const area = (Math.PI / 4) * core ** 2;
  const rough = Math.atan(setup.friction / Math.cos((FLANK_DEG * Math.PI) / 180));
  const slope = Math.tan(Math.atan(pitch / (Math.PI * middle)) + rough);
  // The arm, mm, from the clamping force to the torque, and the twist as a share of the pull, both in terms of stress.
  const arm = (middle / 2) * slope + NUT_ARM * setup.friction * setup.size;
  const twist = ((Math.sqrt(3) * 1.5 * middle) / core) * slope;

  const load = 1000 * setup.load_kn;
  const torque = (setup.hand_n * setup.spanner_cm) / 100;
  const tight = (1000 * torque) / arm;
  const least = (STIFFER / (1 + STIFFER)) * load;
  const [give, snap] = [yields, breaks].map((stress) => (limitN(stress, area, twist, load) * arm) / 1000);
  const pulled = Math.max(tight + load / (1 + STIFFER), load);

  const left = torque >= snap ? 0 : tight;
  return {
    torque_nm: torque,
    share: pitch / (2 * Math.PI) / arm,
    clamp_kn: left / 1000,
    clamp_t: left / GRAVITY / 1000,
    stretch_mm: (left * GRIP_MM) / (STEEL_MPA * area),
    bolt_kn: left ? Math.max(left + load / (1 + STIFFER), load) / 1000 : 0,
    joint_kn: Math.max(0, left - least) / 1000,
    open_kn: (left * (1 + STIFFER)) / STIFFER / 1000,
    used: Math.hypot(pulled, twist * tight) / area / yields,
    least_nm: (least * arm) / 1000,
    give_nm: give,
    snap_nm: snap,
    bare_snap_nm: (limitN(breaks, area, twist, 0) * arm) / 1000,
    verdict: verdictOf(torque, (least * arm) / 1000, give, snap),
  };
}
