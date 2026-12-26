/**
 * Leaning out of the bend, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/lean_angle.py`:
 * the slant of the line from the centre of mass to the tyre's foot, the bike's lean with the rider in line and hanging
 * off, and the speed at which both lean alike, held to it by `simulate.test.ts`.
 *
 * Why here: the rider slides off his seat while the reader moves the sliders, and bike, chart and figures follow at once.
 * Closed forms, no time loop. A change to the model is made in Python first.
 */

const G = 9.80665;
export const RIDER_SHARE = 1 / 3;
export const GRIP = 1.2;

/** The engine's `Setup`. */
export interface Setup {
  speed_kmh: number;
  radius_m: number;
  shift_cm: number;
  tyre_cm: number;
  height_m: number;
}

/** The engine's `LeanFigures`. */
export interface LeanFigures {
  grip_needed: number;
  hold_kmh: number;
  ridden_kmh: number;
  ideal_deg: number;
  inline_deg: number;
  lean_deg: number;
  faster_kmh: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && lo <= x && x <= hi;
const degrees = (rad: number) => (rad * 180) / Math.PI;

function checkSetup(s: Setup): void {
  if (!within(s.speed_kmh, 0, 200)) throw new Error("the speed is from 0 to 200 km/h");
  if (!within(s.radius_m, 10, 200)) throw new Error("the bend's radius is from 10 to 200 m");
  if (!within(s.shift_cm, -10, 30)) throw new Error("the rider moves from 10 cm outwards to 30 cm inwards");
  if (!within(s.tyre_cm, 0, 31)) throw new Error("the tyre is from 0 to 31 cm wide");
  if (!within(s.height_m, 0.5, 0.8)) throw new Error("the centre of mass is from 0.5 to 0.8 m up");
}

function leanRad(slant: number, tyreM: number, alongM: number, asideM: number): number {
  const turned = Math.atan2(asideM, alongM);
  return slant + Math.asin((tyreM * Math.sin(slant)) / Math.hypot(alongM, asideM)) - turned;
}

export function figures(s: Setup): LeanFigures {
  checkSetup(s);
  const half = s.tyre_cm / 200;
  const along = s.height_m - half;
  const aside = (RIDER_SHARE * s.shift_cm) / 100;
  const pull = G * s.radius_m;
  const hold = 3.6 * Math.sqrt(GRIP * pull);
  const ridden = Math.min(s.speed_kmh, hold);
  const slant = Math.atan((ridden / 3.6) ** 2 / pull);
  const inline = leanRad(slant, half, along, 0);
  // The centre of mass as seen from where the tyre touches the road, the bike leaned as with a rider in line.
  const inwards = along * Math.sin(inline) + aside * Math.cos(inline);
  const upwards = half + along * Math.cos(inline) - aside * Math.sin(inline);
  const faster = 3.6 * Math.sqrt(Math.max(0, (pull * inwards) / upwards));
  return {
    grip_needed: (s.speed_kmh / 3.6) ** 2 / pull,
    hold_kmh: hold,
    ridden_kmh: ridden,
    ideal_deg: degrees(slant),
    inline_deg: degrees(inline),
    lean_deg: degrees(leanRad(slant, half, along, aside)),
    faster_kmh: Math.min(faster, hold),
  };
}
