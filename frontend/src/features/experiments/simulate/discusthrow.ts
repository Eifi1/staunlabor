/**
 * The discus against the wind, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/discus_flight.py` — the air's lift and drag on the disc at any angle, its flight
 * in a wind from ahead or behind, the best throw for a wind, both over every wind, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and the ways, the arrows and the chart follow at once. The page's start comes
 * with the defaults. A change to the model is made in Python first.
 */

const MASS_KG = 2;
const DIAMETER_M = 0.221;
const AIR_KG_M3 = 1.2;
const G_M_S2 = 9.81;
const HAND_M = 1.6;
const ANGLE_STEP_DEG = 5;
export const DRAG: readonly number[] = [
  0.05, 0.05, 0.07, 0.12, 0.22, 0.35, 0.45, 0.48, 0.56, 0.67, 0.74, 0.8, 0.88, 0.91, 0.9, 0.89, 0.88, 0.9, 0.92,
];
export const LIFT: readonly number[] = [
  0, 0.12, 0.27, 0.43, 0.61, 0.79, 0.65, 0.56, 0.53, 0.52, 0.48, 0.44, 0.36, 0.29, 0.23, 0.15, 0.1, 0.07, 0,
];
export const WIND_M_S: readonly [number, number] = [-10, 10];
export const SPEED_M_S: readonly [number, number] = [18, 28];
export const RELEASE_DEG: readonly [number, number] = [15, 60];
export const TILT_DEG: readonly [number, number] = [0, 60];
const STEP_S = 0.02;
const SEARCH_FROM: readonly [number, number] = [38, 26];
const STRIDES_DEG: readonly number[] = [8, 4, 2, 1];
const NEIGHBOURS: readonly (readonly [number, number])[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [-1, -1],
  [1, -1],
  [-1, 1],
];

/** The engine's `Throw`: the wind, minus from behind; the speed, the direction and how far the disc's front stands up. */
export interface Throw {
  wind_m_s: number;
  speed_m_s: number;
  release_deg: number;
  tilt_deg: number;
}

/** The engine's `Moment`: place, speed over the ground, and the air on the disc, lift and drag as shares of its weight. */
export interface Moment {
  t_s: number;
  x_m: number;
  y_m: number;
  vx_m_s: number;
  vy_m_s: number;
  attack_deg: number;
  lift: number;
  drag: number;
}

export interface Flight {
  moments: Moment[];
  range_m: number;
  time_s: number;
  top_m: number;
}

/** The farthest throw at a speed in a wind, in whole degrees. */
export interface Best {
  release_deg: number;
  tilt_deg: number;
  range_m: number;
}

export interface DiscusFigures {
  range_m: number;
  still_m: number;
  gain_m: number;
  turned_m: number;
  vacuum_m: number;
  time_s: number;
  top_m: number;
  airspeed_m_s: number;
  attack_deg: number;
  most_lift: number;
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

function within(value: number, [lowest, highest]: readonly [number, number], says: string): void {
  if (!(value >= lowest && value <= highest)) throw new Error(`${says} ${lowest} to ${highest}`);
}

function check(thrown: Throw): void {
  within(thrown.wind_m_s, WIND_M_S, "the wind in m/s is");
  within(thrown.speed_m_s, SPEED_M_S, "the speed in m/s is");
  within(thrown.release_deg, RELEASE_DEG, "the direction in degrees is");
  within(thrown.tilt_deg, TILT_DEG, "the tilt in degrees is");
}

/** Lift and drag coefficient at an angle between disc and stream, any angle: they repeat after 180°. */
export function coefficients(attackDeg: number): [number, number] {
  const angle = attackDeg - 180 * Math.floor((attackDeg + 90) / 180);
  const sign = angle < 0 ? -1 : 1;
  const place = Math.abs(angle) / ANGLE_STEP_DEG;
  const i = Math.min(Math.trunc(place), LIFT.length - 2);
  const part = place - i;
  const at = (table: readonly number[]) => table[i] + part * (table[i + 1] - table[i]);
  return [sign * at(LIFT), at(DRAG)];
}

/** The air on the disc: the angle, and lift and drag as accelerations. */
function air(thrown: Throw, vx: number, vy: number): [number, number, number] {
  const ux = vx + thrown.wind_m_s;
  const attack = thrown.tilt_deg - degrees(Math.atan2(vy, ux));
  const [lift, drag] = coefficients(attack);
  const push = ((AIR_KG_M3 * Math.PI * DIAMETER_M ** 2) / 8 / MASS_KG) * (ux * ux + vy * vy);
  return [attack, push * lift, push * drag];
}

function pull(thrown: Throw, vx: number, vy: number): [number, number] {
  const [, lift, drag] = air(thrown, vx, vy);
  const ux = vx + thrown.wind_m_s;
  const u = Math.hypot(ux, vy) || 1;
  return [-(drag * ux + lift * vy) / u, -G_M_S2 - (drag * vy - lift * ux) / u];
}

/** The whole way, a moment every 0.02 s and the landing. */
export function flight(thrown: Throw): Flight {
  check(thrown);
  let x = 0;
  let y = HAND_M;
  let t = 0;
  let vx = thrown.speed_m_s * Math.cos(radians(thrown.release_deg));
  let vy = thrown.speed_m_s * Math.sin(radians(thrown.release_deg));
  const h = STEP_S;
  const moment = (): Moment => {
    const [attack, lift, drag] = air(thrown, vx, vy);
    return {
      t_s: t,
      x_m: x,
      y_m: y,
      vx_m_s: vx,
      vy_m_s: vy,
      attack_deg: attack,
      lift: lift / G_M_S2,
      drag: drag / G_M_S2,
    };
  };
  const moments = [moment()];
  for (;;) {
    const [ax, ay] = pull(thrown, vx, vy);
    const [bx, by] = pull(thrown, vx + (h / 2) * ax, vy + (h / 2) * ay);
    const [cx, cy] = pull(thrown, vx + (h / 2) * bx, vy + (h / 2) * by);
    const [dx, dy] = pull(thrown, vx + h * cx, vy + h * cy);
    const x1 = x + h * vx + ((h * h) / 6) * (ax + bx + cx);
    const y1 = y + h * vy + ((h * h) / 6) * (ay + by + cy);
    const share = y1 > 0 ? 1 : y / (y - y1);
    x += share * (x1 - x);
    y = y1 > 0 ? y1 : 0;
    t += share * h;
    vx += ((share * h) / 6) * (ax + 2 * bx + 2 * cx + dx);
    vy += ((share * h) / 6) * (ay + 2 * by + 2 * cy + dy);
    moments.push(moment());
    if (y1 <= 0) return { moments, range_m: x, time_s: t, top_m: Math.max(...moments.map((m) => m.y_m)) };
  }
}

/** The same throw without any air: the parabola from the hand to the ground. */
function vacuumRange(thrown: Throw): number {
  check(thrown);
  const up = thrown.speed_m_s * Math.sin(radians(thrown.release_deg));
  const along = thrown.speed_m_s * Math.cos(radians(thrown.release_deg));
  return (along * (up + Math.sqrt(up * up + 2 * G_M_S2 * HAND_M))) / G_M_S2;
}

/** The direction and tilt that carry farthest, uphill from a usual throw in ever smaller strides. */
export function bestThrow(speed_m_s: number, wind_m_s: number): Best {
  const far = (release_deg: number, tilt_deg: number) => flight({ wind_m_s, speed_m_s, release_deg, tilt_deg }).range_m;
  let [release, tilt] = SEARCH_FROM;
  let best = far(release, tilt);
  for (const stride of STRIDES_DEG) {
    let climbing = true;
    while (climbing) {
      climbing = false;
      for (const [i, j] of NEIGHBOURS) {
        const r = release + i * stride;
        const s = tilt + j * stride;
        if (r < RELEASE_DEG[0] || r > RELEASE_DEG[1] || s < TILT_DEG[0] || s > TILT_DEG[1]) continue;
        const reached = far(r, s);
        if (reached > best) {
          [release, tilt, best, climbing] = [r, s, reached, true];
          break;
        }
      }
    }
  }
  return { release_deg: release, tilt_deg: tilt, range_m: best };
}

/** The winds of the page's chart: every metre a second. */
export const winds = (): number[] => Array.from({ length: WIND_M_S[1] - WIND_M_S[0] + 1 }, (_, i) => WIND_M_S[0] + i);

/** The best throw in each of the chart's winds. */
export const bestByWind = (speed_m_s: number): Best[] => winds().map((wind) => bestThrow(speed_m_s, wind));

/** The reader's own throw, unchanged, in each of the chart's winds. */
export const rangeByWind = (thrown: Throw): number[] =>
  winds().map((wind_m_s) => flight({ ...thrown, wind_m_s }).range_m);

/** The page's numbers for a throw: in its wind, in still air, in the same wind turned round, and without air. */
export function figures(thrown: Throw): DiscusFigures {
  const inWind = (wind_m_s: number) => flight({ ...thrown, wind_m_s }).range_m;
  const flown = flight(thrown);
  const first = flown.moments[0];
  const still = inWind(0);
  return {
    range_m: flown.range_m,
    still_m: still,
    gain_m: flown.range_m - still,
    turned_m: inWind(-thrown.wind_m_s),
    vacuum_m: vacuumRange(thrown),
    time_s: flown.time_s,
    top_m: flown.top_m,
    airspeed_m_s: Math.hypot(first.vx_m_s + thrown.wind_m_s, first.vy_m_s),
    attack_deg: first.attack_deg,
    most_lift: Math.max(...flown.moments.map((m) => m.lift)),
  };
}
