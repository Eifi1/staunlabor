/**
 * Against the wind in a zigzag, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/upwind_sailing.py` — the felt wind, the sail's lift and
 * drag, what holds the keelboat and the ice yacht back, the speed the wind keeps up, the best sail
 * on a course and the best course to windward, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader turns the boat and lets the sail out, and the drawing, the figures and the
 * zigzag follow at once. A change to the model is made in Python first, which also says where the
 * numbers come from and what is left out.
 */

export type Craft = "keelboat" | "iceboat";
type SailState = "flutters" | "pulls" | "stalled";

export const AIR_KG_M3 = 1.225;
export const WATER_KG_M3 = 1025.0;
export const G0 = 9.80665;
export const ATTACHED = [
  [0.0, 0.0431, 0.0],
  [7.0, 0.02586, 0.86207],
  [9.0, 0.02328, 1.05172],
  [12.0, 0.02328, 1.16379],
  [28.0, 0.03259, 1.34698],
] as const;
export const STALL_DEG = 28.0;
export const SQUARE_CD = 1.34483;
export const KPP = 0.01379;
export const SPAN = 1.1;
export const KEEL_SAIL_M2 = 32.98;
export const KEEL_RIG_M = 10.0;
export const KEEL_WINDAGE_M2 = 1.5;
export const WETTED_M2 = 11.73;
export const DRAUGHT_M = 1.23;
export const WATERLINE_M = 6.1;
export const FRICTION = 0.0029;
export const FORM = 0.3;
export const WAVES = 1.0;
export const ICE_SAIL_M2 = 67 * 0.3048 ** 2;
export const ICE_RIG_M = 16 * 0.3048;
export const ICE_KG = 150 * 0.45359237 + 80.0;
export const ICE_FRICTION = 0.008;
export const ICE_WINDAGE_M2 = 0.6;
export const WIND_M_S = [1.0, 12.0] as const;
export const COURSE_DEG = [0.0, 180.0] as const;
export const BOOM_DEG = [0.0, 90.0] as const;
export const MARK_M = 300.0;
export const STEPS = 100;
export const HALVINGS = 45;
export const MOST_HULL = 3.0;
export const MOST_WINDS = 10.0;
export const BOOM_STEP = 3;
export const COURSE_STEP = 5;
export const CREEP = 1e-6;

/** The engine's `Boat`: the craft, the true wind in m/s, the course off the wind and the sail off the course, degrees. */
export interface Boat {
  craft: Craft;
  wind_m_s: number;
  course_deg: number;
  boom_deg: number;
}

interface Balance {
  apparent_m_s: number;
  apparent_deg: number;
  attack_deg: number;
  lift_n: number;
  drag_n: number;
  drive_n: number;
  side_n: number;
}

/** The engine's `SailFigures`. */
export interface SailFigures extends Balance {
  speed_m_s: number;
  ratio: number;
  windward_m_s: number;
  state: SailState;
  sail_deg: number;
  hull_deg: number | null;
  way_m: number | null;
  time_s: number | null;
}

/** The engine's `Trim`: a course, the sail that is fastest on it, how fast. */
interface Trim {
  course_deg: number;
  boom_deg: number;
  speed_m_s: number;
}

/** The engine's `Courses`: every fifth course with its best sail, and the best to windward. */
export interface Courses {
  trims: Trim[];
  best: Trim;
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** The engine's `Boat.__post_init__`: the same bounds, the same refusals. */
function checkBoat(b: Boat): void {
  if (b.craft !== "keelboat" && b.craft !== "iceboat") throw new Error("the craft is a keelboat or an iceboat");
  const bounds = [
    ["the wind", b.wind_m_s, WIND_M_S],
    ["the course", b.course_deg, COURSE_DEG],
    ["the sail", b.boom_deg, BOOM_DEG],
  ] as const;
  for (const [name, value, [low, high]] of bounds) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
}

export function hullSpeedMS(): number {
  return Math.sqrt((G0 * WATERLINE_M) / (2 * Math.PI));
}

const sailM2 = (craft: Craft) => (craft === "keelboat" ? KEEL_SAIL_M2 : ICE_SAIL_M2);

function liftPrice(craft: Craft): number {
  const rig = craft === "keelboat" ? KEEL_RIG_M : ICE_RIG_M;
  return KPP + sailM2(craft) / (Math.PI * (SPAN * rig) ** 2);
}

/** `[C_L, C_D]` of the sail at an angle to the felt wind, the lift's own drag in it. */
export function polar(craft: Craft, attackDeg: number): [number, number] {
  if (attackDeg <= 0) return [0, ATTACHED[0][1]];
  const k = liftPrice(craft);
  if (attackDeg <= STALL_DEG) {
    let i = 1;
    while (attackDeg > ATTACHED[i][0]) i += 1;
    const [a0, d0, l0] = ATTACHED[i - 1];
    const [a1, d1, l1] = ATTACHED[i];
    const share = (attackDeg - a0) / (a1 - a0);
    const cl = l0 + share * (l1 - l0);
    return [cl, d0 + share * (d1 - d0) + k * cl * cl];
  }
  const [, viscous, ls] = ATTACHED[ATTACHED.length - 1];
  const ds = viscous + k * ls * ls;
  const [s0, c0] = [Math.sin(radians(STALL_DEG)), Math.cos(radians(STALL_DEG))];
  const a2 = ((ls - SQUARE_CD * s0 * c0) * s0) / (c0 * c0);
  const b2 = (ds - SQUARE_CD * s0 * s0) / c0;
  const [s, c] = [Math.sin(radians(attackDeg)), Math.cos(radians(attackDeg))];
  return [SQUARE_CD * s * c + (a2 * c * c) / s, SQUARE_CD * s * s + b2 * c];
}

/** The felt wind's speed and its angle off the course, degrees. */
export function apparent(wind: number, courseDeg: number, speed: number): [number, number] {
  const ahead = wind * Math.cos(radians(courseDeg)) + speed;
  const across = wind * Math.sin(radians(courseDeg));
  return [Math.hypot(ahead, across), degrees(Math.atan2(across, ahead))];
}

function balance(b: Boat, speed: number): Balance {
  const [felt, beta] = apparent(b.wind_m_s, b.course_deg, speed);
  const attack = beta - b.boom_deg;
  const [cl, cd] = polar(b.craft, attack);
  const press = 0.5 * AIR_KG_M3 * felt * felt;
  const area = sailM2(b.craft);
  const lift = press * area * cl;
  const drag = press * (area * cd + (b.craft === "keelboat" ? KEEL_WINDAGE_M2 : ICE_WINDAGE_M2));
  const [s, c] = [Math.sin(radians(beta)), Math.cos(radians(beta))];
  return {
    apparent_m_s: felt,
    apparent_deg: beta,
    attack_deg: attack,
    lift_n: lift,
    drag_n: drag,
    drive_n: lift * s - drag * c,
    side_n: lift * c + drag * s,
  };
}

function resistance(craft: Craft, speed: number, sideN: number): number {
  if (craft === "iceboat") return ICE_FRICTION * ICE_KG * G0;
  const press = 0.5 * WATER_KG_M3 * speed * speed;
  const hull = press * WETTED_M2 * FRICTION * (1 + FORM + WAVES * (speed / hullSpeedMS()) ** 4);
  return hull + (sideN * sideN) / (press * Math.PI * DRAUGHT_M ** 2);
}

function spare(b: Boat, speed: number): number {
  const at = balance(b, speed);
  return at.drive_n - resistance(b.craft, speed, at.side_n);
}

/** The fastest speed the wind keeps up, m/s; naught where it keeps up none. */
function speedOf(b: Boat): number {
  checkBoat(b);
  const most = b.craft === "keelboat" ? MOST_HULL * hullSpeedMS() : MOST_WINDS * b.wind_m_s;
  const step = most / STEPS;
  for (let i = STEPS; i > 0; i--) {
    if (spare(b, i * step) > 0) {
      let [low, high] = [i * step, (i + 1) * step];
      for (let k = 0; k < HALVINGS; k++) {
        const middle = (low + high) / 2;
        if (spare(b, middle) > 0) low = middle;
        else high = middle;
      }
      return low;
    }
  }
  return 0;
}

/** The sail let out to the whole degree that is fastest on this course. */
export function bestBoom(craft: Craft, wind: number, courseDeg: number): Trim {
  const tried = (boom: number) => speedOf({ craft, wind_m_s: wind, course_deg: courseDeg, boom_deg: boom });
  let [fast, boom] = [tried(0), 0];
  for (let at = BOOM_STEP; at <= 90; at += BOOM_STEP) {
    const v = tried(at);
    if (v > fast) [fast, boom] = [v, at];
  }
  const middle = boom;
  for (let at = Math.max(0, middle - BOOM_STEP + 1); at <= Math.min(90, middle + BOOM_STEP - 1); at++) {
    const v = tried(at);
    if (v > fast) [fast, boom] = [v, at];
  }
  return { course_deg: courseDeg, boom_deg: boom, speed_m_s: fast };
}

/** `V·cos γ`: how fast the craft comes nearer to where the wind comes from. */
function toWindward(courseDeg: number, speed: number): number {
  return speed * Math.cos(radians(courseDeg));
}

/** Every fifth course with its best sail, and the whole degree that gains most to windward. */
export function courses(craft: Craft, wind: number): Courses {
  const trims: Trim[] = [];
  for (let c = 0; c <= 180; c += COURSE_STEP) trims.push(bestBoom(craft, wind, c));
  const gain = (trim: Trim) => toWindward(trim.course_deg, trim.speed_m_s);
  let best = trims[0];
  for (const trim of trims) if (gain(trim) > gain(best)) best = trim;
  const middle = best.course_deg;
  for (let c = Math.max(0, middle - COURSE_STEP + 1); c < middle + COURSE_STEP; c++) {
    const trim = bestBoom(craft, wind, c);
    if (gain(trim) > gain(best)) best = trim;
  }
  return { trims, best };
}

/** The page's numbers for this craft, wind, course and sail. */
export function figures(b: Boat): SailFigures {
  const v = speedOf(b);
  const at = balance(b, v);
  const gain = toWindward(b.course_deg, v);
  const reached = gain > CREEP;
  const held = v > 0 ? resistance(b.craft, v, at.side_n) : 0;
  return {
    speed_m_s: v,
    ratio: v / b.wind_m_s,
    windward_m_s: gain,
    ...at,
    state: at.attack_deg <= 0 ? "flutters" : at.attack_deg <= STALL_DEG ? "pulls" : "stalled",
    sail_deg: degrees(Math.atan2(at.drag_n, at.lift_n)),
    hull_deg: v > 0 ? degrees(Math.atan2(held, at.side_n)) : null,
    way_m: reached ? MARK_M / Math.cos(radians(b.course_deg)) : null,
    time_s: reached ? MARK_M / gain : null,
  };
}
