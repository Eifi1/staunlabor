/**
 * Round the Moon and home in the browser: the engine's coasting ship (`circumlunar_flight.py`), ported function for function and held to it by
 * `simulate/cases` (`simulate.test.ts`). The page asks this file, not a route. What the model is and what it leaves out stands in the engine's
 * docstring. Lengths are in km, the Earth and the Moon stand still in a frame that turns with them, the Moon to the right.
 */

export type Course = "landing" | "free";
type Outcome = "home" | "steep" | "shallow" | "miss" | "moon";
/** x, y and their rates, km and km/s, in the turning frame. */
type State = readonly [number, number, number, number];

const GM_EARTH = 398_600.4418;
const GM_MOON = 4_902.800118;
export const EARTH_KM = 6378.137;
export const MOON_KM = 1737.4;
const START_KM = 6555;
const AIR_KM = 121.92;
const CORRIDOR_DEG = [5.25, 7.34] as const;
const AIM_DEG = 6.5;
/** When the landing course is taken, hours after the start. */
export const TURN_H = 28;
const LOW_KM = 117;

/** The bounds: the Moon's distance and the free return's height above the Moon, km; the push, m/s, and its hour. */
export const DISTANCE_KM = [356_500, 406_700] as const;
export const AIM_KM = [150, 5_000] as const;
export const PUSH_M_S = [-10, 60] as const;
export const PUSH_H = [28, 76] as const;

const SHARE = 0.02;
const MOST_STEPS = 6_000;
const HALVINGS = 50;
const ROUNDS = 14;
const FEEL = 1e-6;
const FEEL_M_S = 0.01;
const CLOSE = 1e-4;
const KEPT = 1.05;
const AFTER_S = 7_200;

export interface Setup {
  /** Whether the ship has taken the landing course or stays on the free return. */
  course: Course;
  /** How far the Moon is. */
  distance_km: number;
  /** How high above the Moon's surface the free return passes. */
  aim_km: number;
  /** One more push along the path (a negative one brakes), and when, hours after the start. */
  push_m_s: number;
  push_h: number;
}

/** An hour, and the place from the Earth's centre, km. */
export type Point = readonly [number, number, number];

export interface Flight {
  outcome: Outcome;
  path: Point[];
  /** The lowest height above the Moon and its hour. */
  moon_km: number;
  moon_h: number;
  /** The lowest height above the Earth on the way back (below naught: aimed at the ground), and the hour the way ends. */
  earth_km: number | null;
  home_h: number;
  /** The angle under which the ship meets the air, below the horizontal, and its speed there. */
  angle_deg: number | null;
  entry_km_s: number | null;
}

export interface FreereturnFigures {
  flight: Flight;
  /** The start's speed, and the push onto the landing course (naught on the free return). */
  launch_km_s: number;
  turn_m_s: number;
  /** The push that brings the ship home at the chosen hour, and how much it may be off from edge to edge. */
  needed_m_s: number | null;
  window_m_s: number | null;
  /** How long the same start would take to come back if there were no Moon. */
  without_moon_h: number;
}

interface Pair {
  earth: number;
  moon: number;
  turn: number;
}

const radians = (deg: number) => (deg * Math.PI) / 180;

/** Throws what the engine's `Setup` refuses. */
function check(s: Setup): void {
  if (s.course !== "landing" && s.course !== "free") throw new RangeError("course must be landing or free");
  const bounds = { distance_km: DISTANCE_KM, aim_km: AIM_KM, push_m_s: PUSH_M_S, push_h: PUSH_H };
  for (const name of ["distance_km", "aim_km", "push_m_s", "push_h"] as const) {
    const [low, high] = bounds[name];
    if (!(s[name] >= low && s[name] <= high)) throw new RangeError(`${name} must be ${low} to ${high}`);
  }
}

function pairOf(distance_km: number): Pair {
  const both = GM_EARTH + GM_MOON;
  const share = GM_MOON / both;
  return { earth: -share * distance_km, moon: (1 - share) * distance_km, turn: Math.sqrt(both / distance_km ** 3) };
}

/** The rates of place and speed: both pulls, the centrifugal and the Coriolis force. */
function pull(pair: Pair, [x, y, u, v]: State): State {
  const [a, b, w] = [x - pair.earth, x - pair.moon, pair.turn];
  const [r1, r2] = [Math.sqrt(a * a + y * y), Math.sqrt(b * b + y * y)];
  const [e, m] = [GM_EARTH / (r1 * r1 * r1), GM_MOON / (r2 * r2 * r2)];
  return [u, v, 2 * w * v + w * w * x - e * a - m * b, -2 * w * u + w * w * y - e * y - m * y];
}

const moved = (z: State, k: State, h: number): State => [
  z[0] + h * k[0],
  z[1] + h * k[1],
  z[2] + h * k[2],
  z[3] + h * k[3],
];

/** One step of Runge and Kutta's fourth order. */
function step(pair: Pair, z: State, h: number): State {
  const k1 = pull(pair, z);
  const k2 = pull(pair, moved(z, k1, h / 2));
  const k3 = pull(pair, moved(z, k2, h / 2));
  const k4 = pull(pair, moved(z, k3, h));
  const mean = (i: 0 | 1 | 2 | 3) => (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) / 6;
  return moved(z, [mean(0), mean(1), mean(2), mean(3)], h);
}

function far(z: State, body: number): number {
  const a = z[0] - body;
  return Math.sqrt(a * a + z[1] * z[1]);
}

/** A step's length: a fixed share of the time in which one circles the nearer body by a radian. */
function stride(pair: Pair, z: State): number {
  const [r1, r2] = [far(z, pair.earth), far(z, pair.moon)];
  return SHARE * Math.min(Math.sqrt((r1 * r1 * r1) / GM_EARTH), Math.sqrt((r2 * r2 * r2) / GM_MOON));
}

/** More than naught while the ship moves away from a body. */
const receding = (z: State, body: number) => (z[0] - body) * z[2] + z[1] * z[3];

/** The moment within a step `h` from which on `after` holds, by halving. */
function moment(pair: Pair, z: State, h: number, after: (z: State) => boolean): number {
  let [low, high] = [0, h];
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (after(step(pair, z, middle))) high = middle;
    else low = middle;
  }
  return high;
}

/** How long after the start of a step `h` the ship is lowest over a body. */
const lowest = (pair: Pair, z: State, h: number, body: number) => moment(pair, z, h, (at) => receding(at, body) >= 0);

/** The speed as seen from the Earth without the turn. */
const own = (pair: Pair, z: State) => [z[2] - pair.turn * z[1], z[3] + pair.turn * (z[0] - pair.earth)] as const;

/** The angular momentum round the Earth over that of a ship of the same energy that crosses `radius` under `angle_deg`. */
function excess(pair: Pair, z: State, radius: number, angle_deg: number): number {
  const [u, v] = own(pair, z);
  const energy = (u * u + v * v) / 2 - GM_EARTH / far(z, pair.earth);
  const speed = Math.sqrt(2 * (energy + GM_EARTH / radius));
  return (z[0] - pair.earth) * v - z[1] * u - radius * speed * Math.cos(radians(angle_deg));
}

/** From somewhere beyond the Earth's side to the lowest point over the Earth. */
function back(pair: Pair, from: State): State {
  let z = from;
  for (let i = 0; i < MOST_STEPS; i++) {
    const h = stride(pair, z);
    const after = step(pair, z, h);
    if (receding(z, pair.earth) < 0 && receding(after, pair.earth) >= 0 && far(z, pair.earth) < pair.moon / 2)
      return step(pair, z, lowest(pair, z, h, pair.earth));
    z = after;
  }
  throw new RangeError("the ship does not come back");
}

/** Behind the Moon, `shade` off the line, level over its ground, against the Moon's own way. */
function behind(pair: Pair, aim_km: number, speed: number, shade: number): State {
  const [r, c, s] = [MOON_KM + aim_km, Math.cos(shade), Math.sin(shade)];
  return [pair.moon + r * c, r * s, speed * s, -speed * c];
}

/** How far both ends of a way round the Moon are off, the arrival and the level start, and the start itself. */
function ends(pair: Pair, aim_km: number, speed: number, shade: number) {
  const home = back(pair, behind(pair, aim_km, speed, shade));
  const mirrored = back(pair, behind(pair, aim_km, speed, -shade));
  const start: State = [mirrored[0], -mirrored[1], -mirrored[2], mirrored[3]];
  return {
    f: excess(pair, home, EARTH_KM + AIR_KM, AIM_DEG),
    g: excess(pair, mirrored, START_KM, 0),
    start,
  };
}

/** The start of the free return that passes `aim_km` over the Moon: Newton's method for both ends at once. */
function freeReturn(pair: Pair, aim_km: number): State {
  let speed = Math.sqrt((2 * GM_MOON) / (MOON_KM + aim_km) + KEPT);
  let shade = 0;
  for (let i = 0; i < ROUNDS; i++) {
    const { f, g, start } = ends(pair, aim_km, speed, shade);
    if (Math.abs(f) + Math.abs(g) < CLOSE) return start;
    const faster = ends(pair, aim_km, speed + FEEL, shade);
    const beside = ends(pair, aim_km, speed, shade + FEEL);
    const [a, b] = [(faster.f - f) / FEEL, (beside.f - f) / FEEL];
    const [c, d] = [(faster.g - g) / FEEL, (beside.g - g) / FEEL];
    const whole = a * d - b * c;
    speed -= (d * f - b * g) / whole;
    shade -= (a * g - c * f) / whole;
  }
  throw new RangeError("no free return passes there");
}

/** The same place, `push_m_s` faster along the path as seen from the Earth. */
function pushed(pair: Pair, z: State, push_m_s: number): State {
  const [u, v] = own(pair, z);
  const more = push_m_s / 1000 / Math.sqrt(u * u + v * v);
  return [z[0], z[1], z[2] + more * u, z[3] + more * v];
}

/** The state so many seconds on. */
function coast(pair: Pair, from: State, seconds: number): State {
  let [z, left] = [from, seconds];
  for (let i = 0; i < MOST_STEPS; i++) {
    const h = stride(pair, z);
    if (h >= left) return step(pair, z, left);
    z = step(pair, z, h);
    left -= h;
  }
  throw new RangeError("too long a way");
}

/** The lowest height over the Moon from here on. */
function passing(pair: Pair, from: State): number {
  let z = from;
  for (let i = 0; i < MOST_STEPS; i++) {
    const h = stride(pair, z);
    const after = step(pair, z, h);
    if (receding(z, pair.moon) < 0 && receding(after, pair.moon) >= 0)
      return far(step(pair, z, lowest(pair, z, h, pair.moon)), pair.moon) - MOON_KM;
    z = after;
  }
  throw new RangeError("the ship does not pass the Moon");
}

interface Way {
  pair: Pair;
  start: State;
  turn_m_s: number;
}

function solve(course: Course, distance_km: number, aim_km: number): Way {
  const pair = pairOf(distance_km);
  const start = freeReturn(pair, aim_km);
  if (course === "free") return { pair, start, turn_m_s: 0 };
  const there = coast(pair, start, TURN_H * 3600);
  let push = 0;
  for (let i = 0; i < ROUNDS; i++) {
    const off = passing(pair, pushed(pair, there, push)) - LOW_KM;
    if (Math.abs(off) < CLOSE) break;
    const slope = (passing(pair, pushed(pair, there, push + FEEL_M_S)) - LOW_KM - off) / FEEL_M_S;
    push -= off / slope;
  }
  return { pair, start, turn_m_s: push };
}

/** The last way worked out: the push and its hour change far more often than the course does. */
let last: { key: string; way: Way } | null = null;

/** Earth and Moon, the start of the free return, and the push that turns it into the landing course. */
function courseOf(s: Setup): Way {
  const key = `${s.course} ${s.distance_km} ${s.aim_km}`;
  if (last?.key !== key) last = { key, way: solve(s.course, s.distance_km, s.aim_km) };
  return last.way;
}

/** The corridor from edge to edge as angular momentum. */
function corridorWidth(pair: Pair, z: State): number {
  const [shallow, steep] = CORRIDOR_DEG;
  return excess(pair, z, EARTH_KM + AIR_KM, steep) - excess(pair, z, EARTH_KM + AIR_KM, shallow);
}

/** The push along the path that brings the ship home, and how much it may be off; `null` if it takes more than the page's
 *  bounds, or if a push no longer lowers the arrival, as behind the Moon. */
function neededFor({ pair, start, turn_m_s }: Way, push_h: number): { push: number; width: number } | null {
  const turned = pushed(pair, coast(pair, start, TURN_H * 3600), turn_m_s);
  const there = coast(pair, turned, (push_h - TURN_H) * 3600);
  const arrival = (push: number) => back(pair, pushed(pair, there, push));
  const off = (push: number) => excess(pair, arrival(push), EARTH_KM + AIR_KM, AIM_DEG);
  let push = 0;
  for (let i = 0; i < ROUNDS; i++) {
    const here = off(push);
    const slope = (off(push + FEEL_M_S) - here) / FEEL_M_S;
    if (slope >= 0) return null;
    if (Math.abs(here) < CLOSE) return { push, width: corridorWidth(pair, arrival(push)) / -slope };
    push -= here / slope;
    if (!(push >= PUSH_M_S[0] && push <= PUSH_M_S[1])) return null;
  }
  return null;
}

/** At the lowest point over the Earth: how it ends, the angle and the speed at which the air was met, if it was. */
function arrivalOf(pair: Pair, z: State): Pick<Flight, "outcome" | "angle_deg" | "entry_km_s"> {
  const [air, r] = [EARTH_KM + AIR_KM, far(z, pair.earth)];
  if (r >= air) return { outcome: "miss", angle_deg: null, entry_km_s: null };
  const [u, v] = own(pair, z);
  const speed = Math.sqrt(u * u + v * v + 2 * GM_EARTH * (1 / air - 1 / r));
  const level = Math.abs((z[0] - pair.earth) * v - z[1] * u) / (air * speed);
  const angle = (Math.acos(Math.min(1, level)) * 180) / Math.PI;
  const [shallow, steep] = CORRIDOR_DEG;
  return {
    outcome: angle < shallow ? "shallow" : angle > steep ? "steep" : "home",
    angle_deg: angle,
    entry_km_s: speed,
  };
}

/** A way as it is flown: the state now, the time, the steps for the drawing, and how near the Moon it came. */
class Flown {
  z: State;
  t = 0;
  near = Infinity;
  near_t = 0;
  readonly path: Point[];
  private readonly pair: Pair;

  constructor(pair: Pair, start: State) {
    this.pair = pair;
    this.z = start;
    this.path = [[0, start[0] - pair.earth, start[1]]];
  }

  move(h: number): void {
    this.z = step(this.pair, this.z, h);
    this.t += h;
    this.path.push([this.t / 3600, this.z[0] - this.pair.earth, this.z[1]]);
  }

  /** Whether the ship meets the Moon's ground within the step `h`; if so, it is there now. */
  struck(h: number, after: State): boolean {
    const { moon } = this.pair;
    let within = h;
    if (receding(this.z, moon) < 0 && receding(after, moon) >= 0 && far(this.z, moon) < moon / 2) {
      const more = lowest(this.pair, this.z, h, moon);
      const low = far(step(this.pair, this.z, more), moon);
      if (low < this.near) {
        this.near = low;
        this.near_t = this.t + more;
        within = more;
      }
    }
    if (Math.min(this.near, far(after, moon)) >= MOON_KM) return false;
    this.move(moment(this.pair, this.z, within, (at) => far(at, moon) <= MOON_KM));
    this.near = MOON_KM;
    this.near_t = this.t;
    return true;
  }
}

/** The whole way from the start to the lowest point over the Earth or the Moon's ground, pushed onto its course and at `push_h`. */
function fly({ pair, start, turn_m_s }: Way, push_h: number, push_m_s: number): Flight {
  const way = new Flown(pair, start);
  const waiting = [
    [TURN_H, turn_m_s],
    [push_h, push_m_s],
  ];
  for (let i = 0; i < MOST_STEPS; i++) {
    const h = stride(pair, way.z);
    if (waiting.length > 0 && way.t + h >= waiting[0][0] * 3600) {
      const [hour, push] = waiting.shift()!;
      way.move(hour * 3600 - way.t);
      way.z = pushed(pair, way.z, push);
      continue;
    }
    const after = step(pair, way.z, h);
    if (way.struck(h, after)) {
      const nowhere = { earth_km: null, angle_deg: null, entry_km_s: null };
      return {
        outcome: "moon",
        path: way.path,
        moon_km: 0,
        moon_h: way.near_t / 3600,
        home_h: way.t / 3600,
        ...nowhere,
      };
    }
    // Only once it has passed the Moon: at the start, level over the Earth, rounding decides whether it rises or sinks.
    if (way.near < Infinity && receding(way.z, pair.earth) < 0 && receding(after, pair.earth) >= 0) {
      way.move(lowest(pair, way.z, h, pair.earth));
      const [ending, home_h] = [arrivalOf(pair, way.z), way.t / 3600];
      const earth_km = far(way.z, pair.earth) - EARTH_KM;
      if (ending.outcome === "miss") follow(way, pair);
      return { path: way.path, moon_km: way.near - MOON_KM, moon_h: way.near_t / 3600, earth_km, home_h, ...ending };
    }
    way.move(h);
  }
  throw new RangeError("the ship does not come back");
}

/** Two hours more past the Earth, for the drawing. */
function follow(way: Flown, pair: Pair): void {
  const end = way.t + AFTER_S;
  while (way.t < end) way.move(Math.min(stride(pair, way.z), end - way.t));
}

/** The flight of a setup, the push that would bring it home, and the way without a Moon. */
export function figures(setup: Setup): FreereturnFigures {
  check(setup);
  const way = courseOf(setup);
  const { pair, start, turn_m_s } = way;
  const needed = neededFor(way, setup.push_h);
  const [u, v] = own(pair, start);
  const half = 1 / (2 / far(start, pair.earth) - (u * u + v * v) / GM_EARTH);
  return {
    flight: fly(way, setup.push_h, setup.push_m_s),
    launch_km_s: Math.sqrt(u * u + v * v),
    turn_m_s,
    needed_m_s: needed?.push ?? null,
    window_m_s: needed?.width ?? null,
    without_moon_h: (2 * Math.PI * Math.sqrt(half ** 3 / GM_EARTH)) / 3600,
  };
}

/** The lowest height over the Earth after each of these pushes in place of the setup's; `null` where the ship strikes the Moon. */
export function misses(setup: Setup, pushes_m_s: readonly number[]): (number | null)[] {
  check(setup);
  const way = courseOf(setup);
  return pushes_m_s.map((push) => fly(way, setup.push_h, push).earth_km);
}
