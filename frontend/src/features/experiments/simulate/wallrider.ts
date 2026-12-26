/**
 * Round the wall on a motorbike, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/wall_of_death.py`:
 * the least speed that holds, the lean, the wall's push and the slide, held to it by `simulate.test.ts`.
 *
 * Why here: rider, drawings and figures follow the sliders at once. The lean is found by halving, all else is a closed form;
 * no time loop. A change to the model is made in Python first.
 */

const G = 9.80665;
export const WAY_M = 2.5;
const HALVINGS = 60;

/** The engine's `Setup`. */
export interface Setup {
  speed_kmh: number;
  diameter_m: number;
  grip: number;
  height_m: number;
}

/** The engine's `WallFigures`. */
export interface WallFigures {
  least_kmh: number;
  lean_deg: number;
  load_g: number;
  felt_g: number;
  grip_needed: number;
  lap_s: number;
  down_s: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && lo <= x && x <= hi;

function checkSetup(s: Setup): void {
  if (!within(s.speed_kmh, 10, 130)) throw new Error("the speed is from 10 to 130 km/h");
  if (!within(s.diameter_m, 6, 40)) throw new Error("the wall is from 6 to 40 m across");
  if (!within(s.grip, 0.3, 1.2)) throw new Error("the grip is from 0.3 to 1.2");
  if (!within(s.height_m, 0, 0.9)) throw new Error("the centre of mass is from 0 to 0.9 m from the wall");
}

function leanRad(s: Setup, turning: number): number {
  let low = 0;
  let high = Math.PI / 2;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    const circle = s.diameter_m / 2 - s.height_m * Math.cos(middle);
    if (turning * circle * Math.sin(middle) > G * Math.cos(middle)) high = middle;
    else low = middle;
  }
  return (low + high) / 2;
}

export function figures(s: Setup): WallFigures {
  checkSetup(s);
  const radius = s.diameter_m / 2;
  const speed = s.speed_kmh / 3.6;
  const steepest = Math.atan(s.grip);
  const least = radius * Math.sqrt(G / (s.grip * (radius - s.height_m * Math.cos(steepest))));
  const slides = speed < least;
  const turning = (speed / radius) ** 2;
  const lean = slides ? steepest : leanRad(s, turning);
  const load = (turning * (radius - s.height_m * Math.cos(lean))) / G;
  const pull = G * (1 - (speed / least) ** 2);
  return {
    least_kmh: 3.6 * least,
    lean_deg: (lean * 180) / Math.PI,
    load_g: load,
    felt_g: slides ? load * Math.hypot(1, s.grip) : Math.hypot(1, load),
    grip_needed: 1 / load,
    lap_s: (2 * Math.PI * radius) / speed,
    down_s: slides ? Math.sqrt((2 * WAY_M) / pull) : 0,
  };
}
