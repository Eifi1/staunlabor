/**
 * The banked curve, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/banked_curve.py`: the load's
 * lean, the speeds between which the car stays, the grip needed and the slip, held to it by `simulate.test.ts`.
 *
 * Why here: car, drawings and figures follow the sliders at once. All closed forms, no time loop. A change to the model is
 * made in Python first.
 */

const G = 9.80665;
export const WAY_M = 2.5;

/** The engine's `Setup`. */
export interface Setup {
  speed_kmh: number;
  radius_m: number;
  bank_deg: number;
  grip: number;
}

/** The engine's `CurveFigures`. */
export interface CurveFigures {
  neutral_kmh: number;
  slowest_kmh: number;
  fastest_kmh: number;
  lean_deg: number;
  felt_g: number;
  grip_needed: number;
  edge_s: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && lo <= x && x <= hi;

function checkSetup(s: Setup): void {
  if (!within(s.speed_kmh, 0, 250)) throw new Error("the speed is from 0 to 250 km/h");
  if (!within(s.radius_m, 15, 2000)) throw new Error("the bend's radius is from 15 to 2000 m");
  if (!within(s.bank_deg, 0, 45)) throw new Error("the road is tilted by 0 to 45 degrees");
  if (!within(s.grip, 0.01, 0.9)) throw new Error("the grip is from 0.01 to 0.9");
}

const balancedKmh = (radius: number, tilt: number) => (tilt > 0 ? 3.6 * Math.sqrt(radius * G * Math.tan(tilt)) : 0);

export function figures(s: Setup): CurveFigures {
  checkSetup(s);
  const bank = (s.bank_deg * Math.PI) / 180;
  const holds = Math.atan(s.grip);
  const outwards = (s.speed_kmh / 3.6) ** 2 / (s.radius_m * G);
  const along = outwards * Math.cos(bank) - Math.sin(bank);
  const pressing = Math.cos(bank) + outwards * Math.sin(bank);
  const pull = G * (Math.abs(along) - s.grip * pressing);
  return {
    neutral_kmh: balancedKmh(s.radius_m, bank),
    slowest_kmh: balancedKmh(s.radius_m, bank - holds),
    fastest_kmh: balancedKmh(s.radius_m, bank + holds),
    lean_deg: (Math.atan(outwards) * 180) / Math.PI,
    felt_g: Math.hypot(1, outwards),
    grip_needed: along / pressing,
    edge_s: pull > 0 ? Math.sqrt((2 * WAY_M) / pull) : 0,
  };
}
