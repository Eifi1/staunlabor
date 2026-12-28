/**
 * The board sticks to the feet, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/skateboard_ollie.py` — the
 * tail's strike, the board under the front foot, the rear foot's catch, the rider's throw and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader sees the jump at the screen's pace. Closed forms and one integral, no time loop. Not ported: the strike's turning
 * before the blow and its lost energy, which only the checks read, and the page's jump, which comes with the defaults. A change to the model
 * is made in Python first.
 */

const G0 = 9.80665;
const MASS_KG = 2.377;
const INERTIA_KG_M2 = 0.122;
export const DROP_M = 0.0147;
export const FLAT_M = 0.57;
export const BASE_M = 0.444;
export const TAIL_M = 0.13;
export const TAIL_DEG = 20;
export const TRUCK_M = 0.053;
export const WHEEL_M = 0.0245;
const BOUNCE = 0.8;
const RIDER_M = 1.164;
export const LEGS_M: readonly [number, number] = [0.466, 1.13];
const PANELS = 40;
const STEPS = 200;

/** The engine's `Ollie`: the tail's speed at the strike, m/s, the front foot's force, N, and place ahead of the middle, m, the grip, and how
 *  far the rider's centre of mass rises, m. */
export interface Ollie {
  tail_m_s: number;
  foot_n: number;
  foot_m: number;
  grip: number;
  jump_m: number;
}

/** The engine's `Moment`. */
export interface Moment {
  tilt_deg: number;
  height_m: number;
  rider_m: number;
}

/** The engine's `OllieFigures`. */
export interface OllieFigures {
  impulse_ns: number;
  rise_m_s: number;
  turn_deg_s: number;
  level_s: number | null;
  level_m: number | null;
  legs_m: number | null;
  down_s: number;
  air_s: number;
}

const BOUNDS: readonly (readonly [keyof Ollie, number, number])[] = [
  ["tail_m_s", 1, 4],
  ["foot_n", 0, 100],
  ["foot_m", 0.1, 0.285],
  ["grip", 0, 1.5],
  ["jump_m", 0, 0.5],
];

/** The engine's `Ollie.__post_init__`: the same bounds, the same refusals. */
function checkOllie(o: Ollie): void {
  for (const [name, lowest, highest] of BOUNDS) {
    if (!(o[name] >= lowest && o[name] <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
  }
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** What the strike leaves: the deck's steepness, rad, the centre of mass's height, m, the turning, rad/s, the speed upwards, m/s, the blow, N·s. */
interface Hit {
  steep: number;
  height: number;
  turn: number;
  rise: number;
  impulse: number;
}

/** The tail strikes the ground while the rear wheels still stand on it. */
function strike(tail: number): Hit {
  const back = (FLAT_M - BASE_M) / 2 + TAIL_M * Math.cos(radians(TAIL_DEG));
  const up = TRUCK_M + TAIL_M * Math.sin(radians(TAIL_DEG));
  const steep = Math.atan2(up, back) + Math.asin(WHEEL_M / Math.hypot(back, up));
  const behind = Math.sqrt(back ** 2 + up ** 2 - WHEEL_M ** 2);
  const ahead = (BASE_M / 2) * Math.cos(steep) - (TRUCK_M - DROP_M) * Math.sin(steep);
  const lever = behind + ahead;
  const impulse = ((1 + BOUNCE) * tail) / (1 / MASS_KG + lever ** 2 / INERTIA_KG_M2);
  return {
    steep,
    height: WHEEL_M + (BASE_M / 2) * Math.sin(steep) + (TRUCK_M - DROP_M) * Math.cos(steep),
    turn: tail / behind - (lever * impulse) / INERTIA_KG_M2,
    rise: (tail * ahead) / behind + impulse / MASS_KG,
    impulse,
  };
}

/** The lowest of tail, nose and the two wheels above the ground. */
function clearM(tilt: number, height: number): number {
  const [sin, cos] = [Math.sin(tilt), Math.cos(tilt)];
  const tip = FLAT_M / 2 + TAIL_M * Math.cos(radians(TAIL_DEG));
  const over = DROP_M + TAIL_M * Math.sin(radians(TAIL_DEG));
  const ends = height - tip * Math.abs(sin) + over * cos;
  const wheels = height - (BASE_M / 2) * Math.abs(sin) - (TRUCK_M - DROP_M) * cos - WHEEL_M;
  return Math.min(ends, wheels);
}

/** `N·s/I`: how fast the front foot takes the turning away, rad/s². */
const pushOf = (o: Ollie) => (o.foot_n * o.foot_m) / INERTIA_KG_M2;

/** When the foot has levelled the deck, s; for ever where it does not press. */
function levelS(o: Ollie, hit: Hit): number {
  const push = pushOf(o);
  return push === 0 ? Infinity : (hit.turn + Math.sqrt(hit.turn ** 2 + 2 * push * hit.steep)) / push;
}

/** Under the front foot, `t` seconds after the strike: the tilt, rad, the height, m, and the speed upwards, m/s. */
function pressed(o: Ollie, hit: Hit, t: number): { tilt: number; height: number; speed: number } {
  const push = pushOf(o);
  const tilt = (at: number) => hit.steep + hit.turn * at - (push * at ** 2) / 2;
  const width = t / PANELS;
  let gained = 0;
  let risen = 0;
  for (let k = 0; k <= PANELS; k++) {
    const weight = k === 0 || k === PANELS ? 1 : k % 2 ? 4 : 2;
    const angle = tilt(k * width);
    const lift = weight * (o.grip * Math.sin(angle) - Math.cos(angle));
    gained += lift;
    risen += lift * (t - k * width);
  }
  const share = ((o.foot_n / MASS_KG) * width) / 3;
  return {
    tilt: tilt(t),
    height: hit.height + hit.rise * t - (G0 * t ** 2) / 2 + share * risen,
    speed: hit.rise - G0 * t + share * gained,
  };
}

/** The tilt, rad, and the height of the centre of mass, m; once level, thrown with the speed the rear foot's catch has left. */
function board(o: Ollie, t: number): { tilt: number; height: number } {
  const hit = strike(o.tail_m_s);
  const level = levelS(o, hit);
  if (t < level) return pressed(o, hit, t);
  const at = pressed(o, hit, level);
  const turning = pushOf(o) * level - hit.turn;
  const speed = at.speed - (INERTIA_KG_M2 * turning) / ((MASS_KG * FLAT_M) / 2);
  const since = t - level;
  return { tilt: 0, height: at.height + speed * since - (G0 * since ** 2) / 2 };
}

/** `2·√(2·h/g)`: until the rider is back at the height at which he left the board, s. */
const airS = (o: Ollie) => 2 * Math.sqrt((2 * o.jump_m) / G0);

/** The board and its rider `t` seconds after the strike. */
export function moment(o: Ollie, t: number): Moment {
  if (!(t >= 0 && t <= 3)) throw new Error("t_s must be 0 to 3");
  const { tilt, height } = board(o, t);
  const flown = Math.min(t, airS(o));
  return {
    tilt_deg: degrees(tilt),
    height_m: height,
    rider_m: RIDER_M + Math.sqrt(2 * G0 * o.jump_m) * flown - (G0 * flown ** 2) / 2,
  };
}

/** When the board touches the ground again: searched in steps, then by halving. */
function downS(o: Ollie, hit: Hit): number {
  const span = (2 * (hit.rise + Math.sqrt(hit.rise ** 2 + 2 * G0 * hit.height))) / G0;
  const clear = (t: number) => {
    const { tilt, height } = board(o, t);
    return clearM(tilt, height);
  };
  let k = 1;
  while (k < STEPS && clear((span * k) / STEPS) > 0) k += 1;
  let low = (span * (k - 1)) / STEPS;
  let high = (span * k) / STEPS;
  for (let i = 0; i < 40; i++) {
    const middle = (low + high) / 2;
    if (clear(middle) > 0) low = middle;
    else high = middle;
  }
  return low;
}

/** The page's numbers for `o`. */
export function figures(o: Ollie): OllieFigures {
  checkOllie(o);
  const hit = strike(o.tail_m_s);
  const [level, down] = [levelS(o, hit), downS(o, hit)];
  const at = level < down ? moment(o, level) : null;
  return {
    impulse_ns: hit.impulse,
    rise_m_s: hit.rise,
    turn_deg_s: degrees(hit.turn),
    level_s: at ? level : null,
    level_m: at ? at.height_m - (WHEEL_M + TRUCK_M - DROP_M) : null,
    legs_m: at ? at.rider_m - at.height_m - DROP_M : null,
    down_s: down,
    air_s: airS(o),
  };
}
