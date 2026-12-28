/**
 * The flower drawn by a cogwheel, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/spirograph.py`, held to it by
 * `simulate.test.ts`: where the wheel and its pen are after so many rounds, and the figures of the whole flower.
 *
 * Why here: the drawing follows the wheel frame by frame. The sources and what the model leaves out stand in the engine's docstring.
 * A change to the model is made in Python first.
 */

/** The engine's `Setup`: the teeth of the ring and of the wheel, and the hole's distance in hundredths of the wheel's radius. */
export interface Setup {
  ring_teeth: number;
  wheel_teeth: number;
  hole_pct: number;
}

/** The engine's `Place`: the wheel's centre and the pen in ring radii, and how far the wheel is turned, degrees. */
export interface Place {
  centre_x: number;
  centre_y: number;
  pen_x: number;
  pen_y: number;
  turned_deg: number;
}

/** The engine's `Figures`: counts, degrees, and hundredths of the ring's radius. */
export interface Figures {
  shared: number;
  petals: number;
  rounds: number;
  own_turns: number;
  teeth: number;
  step_deg: number;
  far_pct: number;
  near_pct: number;
}

function within(name: string, v: number, lowest: number, highest: number) {
  if (!(v >= lowest && v <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
}

function checked(s: Setup) {
  within("ring_teeth", s.ring_teeth, 90, 120);
  within("wheel_teeth", s.wheel_teeth, 20, 84);
  within("hole_pct", s.hole_pct, 0, 100);
  if (!Number.isInteger(s.ring_teeth) || !Number.isInteger(s.wheel_teeth))
    throw new Error("teeth must be whole numbers");
}

/** The wheel and its pen after `rounds` rounds of the ring; the pen starts farthest out, on the x axis. */
export function place(s: Setup, rounds: number): Place {
  checked(s);
  if (!(Number.isFinite(rounds) && rounds >= 0)) throw new Error("rounds must be a number from 0");
  const wheel = s.wheel_teeth / s.ring_teeth;
  const arm = 1 - wheel;
  const pen = (s.hole_pct / 100) * wheel;
  const own = (rounds * (s.ring_teeth - s.wheel_teeth)) / s.wheel_teeth;
  const around = 2 * Math.PI * (rounds - Math.floor(rounds));
  const back = 2 * Math.PI * (own - Math.floor(own));
  const x = arm * Math.cos(around);
  const y = arm * Math.sin(around);
  return {
    centre_x: x,
    centre_y: y,
    pen_x: x + pen * Math.cos(back),
    pen_y: y - pen * Math.sin(back),
    turned_deg: -360 * (own - Math.floor(own)),
  };
}

/** The greatest number that divides both, as Euclid finds it: the remainder in the smaller one's place until nothing is left. */
function sharedBy(a: number, b: number): number {
  return b === 0 ? a : sharedBy(b, a % b);
}

/** The page's numbers of the flower `s`. */
export function figures(s: Setup): Figures {
  checked(s);
  const [ring, wheel] = [s.ring_teeth, s.wheel_teeth];
  const shared = sharedBy(ring, wheel);
  const circle = s.hole_pct === 0;
  const rounds = circle ? 1 : wheel / shared;
  const arm = (100 * (ring - wheel)) / ring;
  const pen = (s.hole_pct * wheel) / ring;
  return {
    shared,
    petals: circle ? 0 : ring / shared,
    rounds,
    own_turns: (rounds * (ring - wheel)) / wheel,
    teeth: rounds * ring,
    step_deg: (360 * wheel) / ring,
    far_pct: arm + pen,
    near_pct: Math.abs(arm - pen),
  };
}
