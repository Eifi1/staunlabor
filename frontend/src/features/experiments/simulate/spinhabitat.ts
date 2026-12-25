/**
 * Weight made by turning, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rotating_habitat.py` — the weight at a distance from the axis, the ball's
 * straight line seen from outside and the same place as the people in the ring see it, when and where it lands, how far
 * a ball only let go falls behind, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and the drawing and the charts follow at once. Closed forms, no time loop.
 * Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const G0 = 9.80665;
export const PERSON_M = 1.75;
export const PROPOSALS_RPM: readonly number[] = [4, 6, 6, 6, 3];
export const RADIUS_M: readonly [number, number] = [8, 1000];
export const RPM: readonly [number, number] = [0.5, 15];
export const HEIGHT_M: readonly [number, number] = [0.5, 5];
export const SPEED_M_S: readonly [number, number] = [0, 25];
const LONGEST_S = 300;
const STILL_M_S = 1e-9;

export type Throw = "drop" | "up" | "with" | "against";
export const THROWS: readonly Throw[] = ["drop", "up", "with", "against"];

/** The engine's `Setup`: axis to floor, turns a minute, the hand above the floor, the throw and its speed. */
export interface Setup {
  radius_m: number;
  rpm: number;
  height_m: number;
  throw: Throw;
  speed_m_s: number;
}

/** The engine's `HabitatFigures`. */
export interface HabitatFigures {
  feet_ms2: number;
  feet_g: number;
  head_g: number;
  head_less: number;
  rim_m_s: number;
  hand_m_s: number;
  lands_s: number | null;
  offset_m: number | null;
  still: boolean;
  drop_m: number;
  one_g_rpm: number;
  one_g_radius_m: number;
  allowed_by: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the ring's radius, m,", s.radius_m, RADIUS_M],
    ["the turns a minute", s.rpm, RPM],
    ["the hand's height, m,", s.height_m, HEIGHT_M],
    ["the throw's speed, m/s,", s.speed_m_s, SPEED_M_S],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(value >= low && value <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
  if (!THROWS.includes(s.throw)) throw new Error("a ball is let go or thrown up, with or against the turning");
}

export function rate(rpm: number): number {
  return (2 * Math.PI * rpm) / 60;
}

function gravityMs2(rpm: number, fromAxisM: number): number {
  return rate(rpm) ** 2 * fromAxisM;
}

function velocity(s: Setup): [number, number] {
  const hand = rate(s.rpm) * (s.radius_m - s.height_m);
  if (s.throw === "up") return [hand, s.speed_m_s];
  if (s.throw === "with") return [hand + s.speed_m_s, 0];
  if (s.throw === "against") return [hand - s.speed_m_s, 0];
  return [hand, 0];
}

function landsS(s: Setup): number | null {
  const [along, up] = velocity(s);
  const inside = s.radius_m - s.height_m;
  const fast = along ** 2 + up ** 2;
  const left = s.height_m * (2 * s.radius_m - s.height_m);
  const way = inside * up + Math.sqrt((inside * up) ** 2 + fast * left);
  return way < LONGEST_S * fast ? way / fast : null;
}

export function outside(s: Setup, t: number): [number, number] {
  const [along, up] = velocity(s);
  return [along * t, s.height_m + up * t];
}

export function riding(s: Setup, t: number): [number, number] {
  const [x, y] = outside(s, t);
  const turned = rate(s.rpm) * t;
  const down = s.radius_m - y;
  return [
    x * Math.cos(turned) - down * Math.sin(turned),
    s.radius_m - (x * Math.sin(turned) + down * Math.cos(turned)),
  ];
}

function offsetM(s: Setup, t: number | null): number | null {
  if (t === null) return null;
  const [x, y] = riding(s, t);
  return s.radius_m * Math.atan2(x, s.radius_m - y);
}

export function dropOffsetM(radiusM: number, heightM: number): number {
  const tangent = Math.sqrt(heightM * (2 * radiusM - heightM)) / (radiusM - heightM);
  return radiusM * (tangent - Math.atan(tangent));
}

export function figures(s: Setup): HabitatFigures {
  checkSetup(s);
  const feet = gravityMs2(s.rpm, s.radius_m);
  const head = gravityMs2(s.rpm, s.radius_m - PERSON_M);
  const turn = rate(s.rpm);
  const lands = landsS(s);
  return {
    feet_ms2: feet,
    feet_g: feet / G0,
    head_g: head / G0,
    head_less: 1 - head / feet,
    rim_m_s: turn * s.radius_m,
    hand_m_s: turn * (s.radius_m - s.height_m),
    lands_s: lands,
    offset_m: offsetM(s, lands),
    still: Math.hypot(...velocity(s)) < STILL_M_S,
    drop_m: dropOffsetM(s.radius_m, s.height_m),
    one_g_rpm: (Math.sqrt(G0 / s.radius_m) * 60) / (2 * Math.PI),
    one_g_radius_m: G0 / turn ** 2,
    allowed_by: PROPOSALS_RPM.filter((most) => s.rpm <= most).length,
  };
}
