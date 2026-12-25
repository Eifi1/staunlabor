/**
 * Getting up from a chair, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rising_from_chair.py` — the joints and the centre of mass sitting, rising and
 * standing, the lean and the speed that are enough, and the moments at hip and knee — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the figure follows every slider at once and rises before the reader's eyes. A change to the model is made
 * in Python first.
 */

const G0 = 9.80665;
const BODY_KG = 66.0;
const FEET_KG = 1.91;
const SHANKS_KG = 6.14;
const THIGHS_KG = 13.2;
const TRUNK_KG = 44.75;
export const ANKLE_M = 0.05;
const FEET_CENTRE_M = 0.13;
export const FOOT_M = 0.27;
export const ANKLE_HEIGHT_M = 0.07;
const SHANK_M = 0.433;
const THIGH_M = 0.431;
const SHANK_CENTRE_M = 0.246;
const THIGH_CENTRE_M = 0.246;
const TRUNK_CENTRE_M = 0.309;
const LOAD_UP_M = { back: 0.35, hands: 0.49 };
const LOAD_AHEAD_M = { back: -0.2, hands: 0.6 };
const HIP_OVER_SEAT_M = 0.11;
const MOST_LEAN = Math.sin((80 * Math.PI) / 180);
export const LEAN_DEG: [number, number] = [0.0, 60.0];
export const SHIN_DEG: [number, number] = [0.0, 35.0];
export const SEAT_CM: [number, number] = [30.0, 60.0];
export const SPEED_M_S: [number, number] = [0.0, 0.8];
export const LOAD_KG: [number, number] = [0.0, 20.0];

type Point = [number, number];

/** The engine's `Setup`: the trunk's and the shins' lean, the seat's height, the speed on leaving it, and a load. */
export interface Setup {
  lean_deg: number;
  shin_deg: number;
  seat_cm: number;
  speed_m_s: number;
  load_kg: number;
  load_at: "back" | "hands";
}

/** The engine's `Posture`: metres ahead of the heels and above the floor, the trunk's lean in degrees. */
export interface Posture {
  knee: Point;
  hip: Point;
  lean_deg: number;
  load: Point;
  centre: Point;
}

/** The engine's `Figures`. */
export interface StandupFigures {
  ahead_m: number;
  reach_m: number;
  height_m: number;
  verdict: "back" | "up" | "forward";
  needed_deg: number | null;
  needed_m_s: number;
  hip_nm: number;
  knee_nm: number;
  sum_nm: number;
}

const radians = (deg: number) => (deg * Math.PI) / 180;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(s.load_at in LOAD_UP_M)) throw new Error("the load is on the back or in the hands");
  const bounds: [number, [number, number], string][] = [
    [s.lean_deg, LEAN_DEG, "the trunk leans 0 to 60 degrees"],
    [s.shin_deg, SHIN_DEG, "the shins lean 0 to 35 degrees"],
    [s.seat_cm, SEAT_CM, "the seat is 30 to 60 cm high"],
    [s.speed_m_s, SPEED_M_S, "the speed is 0 to 0.8 m/s"],
    [s.load_kg, LOAD_KG, "the load is 0 to 20 kg"],
  ];
  for (const [value, [low, high], what] of bounds) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(what);
  }
}

/** How far the thighs rise from knee to hip, radians. */
function thighAngle(s: Setup): number {
  const knee = ANKLE_HEIGHT_M + SHANK_M * Math.cos(radians(s.shin_deg));
  return Math.asin((s.seat_cm / 100 + HIP_OVER_SEAT_M - knee) / THIGH_M);
}

/** How far the centre moves forwards as the trunk leans from upright to level, m. */
function turnOf(s: Setup): number {
  return (TRUNK_KG * TRUNK_CENTRE_M + s.load_kg * LOAD_UP_M[s.load_at]) / (BODY_KG + s.load_kg);
}

/** The shins' lean and the thighs' rise, radians, and how far ahead the centre were with an upright trunk, m. */
function joints(s: Setup, risen: number): readonly [number, number, number] {
  const shin = radians(s.shin_deg) * (1 - risen * risen);
  const sitting = thighAngle(s);
  const thigh = sitting + (Math.PI / 2 - sitting) * risen;
  const knee = ANKLE_M + SHANK_M * Math.sin(shin);
  const hip = knee - THIGH_M * Math.cos(thigh);
  const moment =
    FEET_KG * FEET_CENTRE_M +
    SHANKS_KG * (ANKLE_M + SHANK_CENTRE_M * Math.sin(shin)) +
    THIGHS_KG * (knee - THIGH_CENTRE_M * Math.cos(thigh)) +
    TRUNK_KG * hip +
    s.load_kg * (hip + LOAD_AHEAD_M[s.load_at]);
  return [shin, thigh, moment / (BODY_KG + s.load_kg)];
}

/** The body sitting (`risen` 0), standing (1) or that share of the way, as the page draws it. */
export function posture(s: Setup, risen: number): Posture {
  checkSetup(s);
  if (!(Number.isFinite(risen) && risen >= 0 && risen <= 1)) throw new Error("risen goes from 0 to 1");
  const [shin, thigh, upright] = joints(s, risen);
  const turn = turnOf(s);
  const start = joints(s, 0)[2] + turn * Math.sin(radians(s.lean_deg));
  const wanted = start + (joints(s, 1)[2] - start) * risen;
  const sine = Math.min(MOST_LEAN, Math.max(0, (wanted - upright) / turn));
  const cosine = Math.sqrt(1 - sine * sine);
  const knee: Point = [ANKLE_M + SHANK_M * Math.sin(shin), ANKLE_HEIGHT_M + SHANK_M * Math.cos(shin)];
  const hip: Point = [knee[0] - THIGH_M * Math.cos(thigh), knee[1] + THIGH_M * Math.sin(thigh)];
  const up = LOAD_UP_M[s.load_at];
  const load: Point = [hip[0] + up * sine + LOAD_AHEAD_M[s.load_at], hip[1] + up * cosine];
  const height =
    ((FEET_KG * ANKLE_HEIGHT_M) / 2 +
      SHANKS_KG * (ANKLE_HEIGHT_M + SHANK_CENTRE_M * Math.cos(shin)) +
      THIGHS_KG * (knee[1] + THIGH_CENTRE_M * Math.sin(thigh)) +
      TRUNK_KG * (hip[1] + TRUNK_CENTRE_M * cosine) +
      s.load_kg * load[1]) /
    (BODY_KG + s.load_kg);
  return { knee, hip, lean_deg: (Math.asin(sine) * 180) / Math.PI, load, centre: [upright + turn * sine, height] };
}

/** The least lean, degrees, that brings the centre over the heels without any speed; null beyond 60 degrees. */
function neededLean(s: Setup): number | null {
  const upright = joints(s, 0)[2];
  if (upright >= 0) return 0;
  const turn = turnOf(s);
  if (-upright > turn * Math.sin(radians(LEAN_DEG[1]))) return null;
  return (Math.asin(-upright / turn) * 180) / Math.PI;
}

/** The moments that hold hip and knee of one leg just off the seat, N·m. */
function moments(s: Setup): readonly [number, number] {
  const p = posture(s, 0);
  const trunk = p.hip[0] + TRUNK_CENTRE_M * Math.sin(radians(s.lean_deg));
  const thighs = p.knee[0] - THIGH_CENTRE_M * Math.cos(thighAngle(s));
  const hip = TRUNK_KG * (trunk - p.hip[0]) + s.load_kg * (p.load[0] - p.hip[0]);
  const knee = TRUNK_KG * (p.knee[0] - trunk) + THIGHS_KG * (p.knee[0] - thighs) + s.load_kg * (p.knee[0] - p.load[0]);
  return [(hip * G0) / 2, (knee * G0) / 2];
}

/** Everything the page says of getting up from this posture. */
export function figures(s: Setup): StandupFigures {
  const [ahead, height] = posture(s, 0).centre;
  const swing = Math.sqrt(height / G0);
  const reach = ahead + s.speed_m_s * swing;
  const [hip, knee] = moments(s);
  return {
    ahead_m: ahead,
    reach_m: reach,
    height_m: height,
    // A lean set to exactly what is needed must count: rounding leaves a hair's breadth.
    verdict: reach < -1e-9 ? "back" : reach > FOOT_M ? "forward" : "up",
    needed_deg: neededLean(s),
    needed_m_s: Math.max(0, -ahead) / swing,
    hip_nm: hip,
    knee_nm: knee,
    sum_nm: hip + knee,
  };
}
