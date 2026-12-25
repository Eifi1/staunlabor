/**
 * Coming home from space, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/reentry_heating.py` — the drag of a cone rounded by a ball, the path through
 * the thinning air by the classical Runge-Kutta step, the heat flow into the foremost point, the page's figures and
 * the same body on flatter and steeper paths — held to it by `simulate.test.ts`.
 *
 * Why here: the reader changes the nose and the path, and the flight and the charts follow at once. Not ported: the
 * page's body, which the page takes from the defaults. A change to the model is made in Python first.
 */

export const AIR_KG_M3 = 1.29;
export const SCALE_M = 7_160.0;
export const EARTH_M = 6_371_000.0;
export const EARTH_M3_S2 = 3.986004418e14;
export const G0 = 9.80665;
export const TOP_M = 6_503_140.0 - EARTH_M;
export const SUTTON_GRAVES = 1.7415e-4;
export const STEFAN_BOLTZMANN = 5.670374419e-8;
export const STAND_OFF = 0.14;
export const TUNGSTEN_K = 3_695.0;
export const CREW_G = 10.0;
export const SLOW_M_S = 300.0;
export const STEP_S = 0.1;

/** The engine's `Body`: the nose's radius over the width, the cone's half-angle, width, mass, speed and path. */
export interface Body {
  nose_share: number;
  cone_deg: number;
  diameter_m: number;
  mass_kg: number;
  speed_km_s: number;
  path_deg: number;
}

export const BOUNDS: Readonly<Record<keyof Body, readonly [low: number, high: number]>> = {
  nose_share: [0.005, 1.2],
  cone_deg: [10, 70],
  diameter_m: [0.4, 5],
  mass_kg: [10, 10_000],
  speed_km_s: [7, 13],
  path_deg: [1, 90],
};

type Ending = "slow" | "ground" | "out";

/** The engine's `Flight`: a point a step, and how it ended. */
export interface Flight {
  height_m: number[];
  speed_m_s: number[];
  heat_w_m2: number[];
  braking_g: number[];
  ending: Ending;
  lasts_s: number;
}

/** The engine's `HeatshieldFigures`. */
export interface HeatshieldFigures {
  nose_m: number;
  shock_m: number;
  drag: number;
  load_kg_m2: number;
  energy_j_kg: number;
  peak_w_m2: number;
  peak_s: number;
  peak_m: number;
  peak_m_s: number;
  wall_k: number;
  heat_j_m2: number;
  most_g: number;
  most_g_m: number;
  ending: Ending;
  lasts_s: number;
  end_m: number;
  end_m_s: number;
}

/** The engine's `Angle`. */
export interface Angle {
  path_deg: number;
  most_g: number;
  ending: Ending;
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** The engine's `Body.__post_init__`: the same bounds, the same refusals. */
function checkBody(b: Body): void {
  for (const name of Object.keys(BOUNDS) as (keyof Body)[]) {
    const [low, high] = BOUNDS[name];
    if (!(b[name] >= low && b[name] <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
}

/** Whether the ball touches the cone inside the width; if not, the front is the ball's cap alone. */
export function hasCone(b: Body): boolean {
  return 2 * b.nose_share * Math.cos(radians(b.cone_deg)) < 1;
}

function drag(b: Body): number {
  if (!hasCone(b)) return 2 - 1 / (2 * b.nose_share) ** 2;
  const sine = Math.sin(radians(b.cone_deg));
  const ball = (2 * b.nose_share) ** 2;
  return ball * (1 - sine ** 4) + 2 * sine * sine * (1 - ball * (1 - sine * sine));
}

function loadKgM2(b: Body): number {
  return b.mass_kg / ((drag(b) * Math.PI * b.diameter_m ** 2) / 4);
}

function airKgM3(height: number): number {
  return AIR_KG_M3 * Math.exp(-height / SCALE_M);
}

function heatWM2(b: Body, height: number, speed: number): number {
  return SUTTON_GRAVES * Math.sqrt(airKgM3(height) / (b.nose_share * b.diameter_m)) * speed ** 3;
}

/** How hot a black wall must be to radiate this heat flow away, K. */
export function wallK(heat: number): number {
  return (heat / STEFAN_BOLTZMANN) ** 0.25;
}

/** The path by the classical Runge-Kutta step of `STEP_S`. */
export function fly(b: Body): Flight {
  checkBody(b);
  const load = loadKgM2(b);
  const slope = (h: number, v: number, down: number): [number, number, number] => {
    const r = EARTH_M + h;
    const pull = EARTH_M3_S2 / (r * r);
    const braking = (airKgM3(h) * v * v) / (2 * load);
    return [-v * Math.sin(down), pull * Math.sin(down) - braking, (pull / v - v / r) * Math.cos(down)];
  };
  const out: Flight = { height_m: [], speed_m_s: [], heat_w_m2: [], braking_g: [], ending: "slow", lasts_s: 0 };
  const half = STEP_S / 2;
  let [h, v, down] = [TOP_M, b.speed_km_s * 1000, radians(b.path_deg)];
  let ending: Ending | null = null;
  for (;;) {
    out.height_m.push(h);
    out.speed_m_s.push(v);
    out.heat_w_m2.push(heatWM2(b, h, v));
    out.braking_g.push((airKgM3(h) * v * v) / (2 * load * G0));
    if (ending) return { ...out, ending, lasts_s: (out.height_m.length - 1) * STEP_S };
    const [a1, b1, c1] = slope(h, v, down);
    const [a2, b2, c2] = slope(h + half * a1, v + half * b1, down + half * c1);
    const [a3, b3, c3] = slope(h + half * a2, v + half * b2, down + half * c2);
    const [a4, b4, c4] = slope(h + STEP_S * a3, v + STEP_S * b3, down + STEP_S * c3);
    h += (STEP_S / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
    v += (STEP_S / 6) * (b1 + 2 * b2 + 2 * b3 + b4);
    down += (STEP_S / 6) * (c1 + 2 * c2 + 2 * c3 + c4);
    if (h <= 0) [h, ending] = [0, "ground"];
    else if (v < SLOW_M_S) ending = "slow";
    else if (h > TOP_M) ending = "out";
  }
}

const greatest = (values: number[]) => values.reduce((most, value) => Math.max(most, value), 0);

/** The page's numbers for `b` and its flight. */
export function figures(b: Body, flight: Flight): HeatshieldFigures {
  const heats = flight.heat_w_m2;
  const last = heats.length - 1;
  const hottest = heats.indexOf(greatest(heats));
  const hardest = flight.braking_g.indexOf(greatest(flight.braking_g));
  const nose = b.nose_share * b.diameter_m;
  return {
    nose_m: nose,
    shock_m: STAND_OFF * nose,
    drag: drag(b),
    load_kg_m2: loadKgM2(b),
    energy_j_kg: (b.speed_km_s * 1000) ** 2 / 2,
    peak_w_m2: heats[hottest],
    peak_s: hottest * STEP_S,
    peak_m: flight.height_m[hottest],
    peak_m_s: flight.speed_m_s[hottest],
    wall_k: wallK(heats[hottest]),
    heat_j_m2: STEP_S * (heats.reduce((sum, heat) => sum + heat, 0) - (heats[0] + heats[last]) / 2),
    most_g: flight.braking_g[hardest],
    most_g_m: flight.height_m[hardest],
    ending: flight.ending,
    lasts_s: flight.lasts_s,
    end_m: flight.height_m[last],
    end_m_s: flight.speed_m_s[last],
  };
}

/** The same body at the same speed on paths of these `angles`. */
export function byAngle(b: Body, angles: readonly number[]): Angle[] {
  return angles.map((path_deg) => {
    const flight = fly({ ...b, path_deg });
    return { path_deg, most_g: greatest(flight.braking_g), ending: flight.ending };
  });
}
