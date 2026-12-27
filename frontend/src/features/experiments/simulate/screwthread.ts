/**
 * The screw that is a ramp, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/screw_thread.py` — the slope of
 * the unrolled thread, what the screw presses with, where the torque goes and what holds the screw — held to it by `simulate.test.ts`.
 *
 * Why here: every slider changes the drawing at once. Closed forms, no time loop. The page's start comes with the defaults. A change to
 * the model is made in Python first.
 */

const GRAVITY = 9.81;
/** ISO metric coarse threads: the nominal diameter and its pitch, mm. */
export const PITCH_MM = { 4: 0.7, 6: 1, 8: 1.25, 12: 1.75 } as const;
const FLANK_DEG = 30;
const HEAD_ARM = 0.625;

export const STARTS: readonly [number, number] = [1, 8];
export const FRICTION: readonly [number, number] = [0, 0.3];
export const TORQUE_NM: readonly [number, number] = [0.05, 1];

export type Size = keyof typeof PITCH_MM;
/** The head rubs on what it presses, or runs on a ball bearing. */
export type Head = "rubs" | "rolls";
/** The clamped parts lie still, or slide to and fro across the screw. */
export type Joint = "still" | "slides";

/** The engine's `Setup`: the thread's size, how many wind side by side, the friction, the fingers' torque, the head and the joint. */
export interface Setup {
  size: Size;
  starts: number;
  friction: number;
  torque_nm: number;
  head: Head;
  joint: Joint;
}

/** The engine's `ScrewFigures`. */
export interface ScrewFigures {
  lead_mm: number;
  round_mm: number;
  ramp_deg: number;
  friction_deg: number;
  clamp_n: number;
  clamp_kg: number;
  ramp_nm: number;
  thread_nm: number;
  head_nm: number;
  share: number;
  thread_holds_nm: number;
  head_holds_nm: number;
  loosen_nm: number;
  least_friction: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!(setup.size in PITCH_MM)) throw new Error("the screw is an M4, M6, M8 or M12");
  if (!(Number.isInteger(setup.starts) && setup.starts >= STARTS[0] && setup.starts <= STARTS[1])) {
    throw new Error("the screw has 1 to 8 threads");
  }
  if (setup.head !== "rubs" && setup.head !== "rolls") throw new Error("the head rubs or rolls");
  if (setup.joint !== "still" && setup.joint !== "slides") throw new Error("the joint is still or slides");
  const bounds: [number, readonly [number, number], string][] = [
    [setup.friction, FRICTION, "the friction is 0 to 0.3"],
    [setup.torque_nm, TORQUE_NM, "the torque is 0.05 to 1 N·m"],
  ];
  for (const [value, [low, high], message] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(message);
  }
}

const degrees = (radians: number) => (radians * 180) / Math.PI;

/** The page's numbers for one screw. */
export function figures(setup: Setup): ScrewFigures {
  checkSetup(setup);
  const pitch = PITCH_MM[setup.size];
  const flank = Math.cos((FLANK_DEG * Math.PI) / 180);
  const middle = setup.size - ((3 * Math.sqrt(3)) / 8) * pitch;
  const lead = setup.starts * pitch;
  const ramp = Math.atan(lead / (Math.PI * middle));
  const rough = Math.atan(setup.friction / flank);
  const under = setup.head === "rubs" ? HEAD_ARM * setup.friction * setup.size : 0;
  const clamp = (1000 * setup.torque_nm) / ((middle / 2) * Math.tan(ramp + rough) + under);

  const slides = setup.joint === "slides";
  const now = slides ? 0 : rough;
  const head = (clamp * under) / 1000;
  const climb = (clamp * lead) / (2 * Math.PI) / 1000;
  const headHolds = slides ? 0 : head;
  // What the thread's middle turns: the force times its radius, N·m.
  const turn = (clamp * middle) / 2 / 1000;
  return {
    lead_mm: lead,
    round_mm: Math.PI * middle,
    ramp_deg: degrees(ramp),
    friction_deg: degrees(now),
    clamp_n: clamp,
    clamp_kg: clamp / GRAVITY,
    ramp_nm: climb,
    thread_nm: turn * (Math.tan(ramp + rough) - Math.tan(ramp)),
    head_nm: head,
    share: climb / setup.torque_nm,
    thread_holds_nm: turn * (Math.tan(now - ramp) + Math.tan(ramp)),
    head_holds_nm: headHolds,
    loosen_nm: turn * Math.tan(now - ramp) + headHolds,
    least_friction: flank * Math.tan(ramp),
  };
}
