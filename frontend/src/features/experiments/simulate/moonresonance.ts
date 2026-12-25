/**
 * Three moons in step: the port of `backend/staunlabor/domain/experiments/laplace_resonance.py`, where the model, its
 * sources and what it leaves out are written down.
 *
 * Why here: twelve years of the three moons are run anew with every move of a slider, and a drawing reads them at every frame.
 * Held to the engine by `cases/moonresonance.json` (`simulate.test.ts`).
 */

/** Pulls in km³/s²: Jupiter alone, Io, Europa, Ganymede. */
const GM_JUPITER = 126_686_534.4;
const GM_MOONS = [5959.91547, 3202.7121, 9887.83275] as const;
/** Jupiter's flattening and its radius at the equator, km. */
const J2 = 0.01478;
const RADIUS_KM = 71_492;
const DAY_S = 86_400;

/** Io, Europa, Ganymede at the start: half the long axis, km; eccentricity; mean longitude, direction of the nearest point, °. */
const START = [
  [422_053.5, 0.00482, 0, 0],
  [671_290.5, 0.009, 0, 180],
  [1_070_653.1, 0.00109, 90, 0],
] as const;
/** The measured laps in days, by which full turns are counted from one sample to the next. */
const LAPS_DAYS = [1.769138, 3.551181, 7.154553] as const;

/** Twelve years of 365 days, steps of a tenth of a day, a sample every five days. */
export const RUN_DAYS = 4380;
const STEPS_DAY = 10;
export const SAMPLE_DAYS = 5;

/** The bounds of the two disturbances, and below how many degrees of swing the moons count as in step. */
export const MOST_AHEAD_DEG = 150;
export const MOST_LONGER_PERCENT = 0.3;
const IN_STEP_DEG = 1;

/** Io at the start: how far ahead of its place, degrees, how much longer its lap, percent; and whether the moons pull. */
export interface Setup {
  ahead_deg: number;
  longer_percent: number;
  pull: boolean;
}

/** The mean longitudes at every sample, degrees, full turns counted on. */
export interface Track {
  pull: boolean;
  io: readonly number[];
  europa: readonly number[];
  ganymede: readonly number[];
}

/** One moment, degrees: the moons, the two meeting places, the angle between them, and where Ganymede stands while Io and Europa
 *  meet. */
export interface Sky {
  io: number;
  europa: number;
  ganymede: number;
  inner: number;
  outer: number;
  angle: number;
  onlooker: number;
}

export type Outcome = "alone" | "kept" | "swings" | "lost";

export interface MoonFigures {
  io_days: number;
  europa_days: number;
  ganymede_days: number;
  lowest: number;
  highest: number;
  inner_rate: number;
  outer_rate: number;
  swing_days: number | null;
  lost_day: number | null;
  outcome: Outcome;
}

/** Place, km, and velocity, km a day, of one moon as seen from Jupiter. */
interface Moon {
  x: number;
  y: number;
  u: number;
  v: number;
}

const rad = (deg: number) => (deg * Math.PI) / 180;

function checkSetup({ ahead_deg, longer_percent }: Setup): void {
  if (!(Math.abs(ahead_deg) <= MOST_AHEAD_DEG)) throw new Error("Io starts at most 150 degrees ahead or behind");
  if (!(Math.abs(longer_percent) <= MOST_LONGER_PERCENT)) {
    throw new Error("Io's lap is at most 0.3 percent longer or shorter");
  }
}

/** Where a moon with these elements is and how it moves. */
function placeOf(axis: number, e: number, lamDeg: number, nearDeg: number, mu: number): Moon {
  const mean = rad(lamDeg - nearDeg);
  const near = rad(nearDeg);
  let angle = mean;
  for (let k = 0; k < 20; k++) angle -= (angle - e * Math.sin(angle) - mean) / (1 - e * Math.cos(angle));
  const flat = Math.sqrt(1 - e * e);
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const [x, y] = [axis * (c - e), axis * flat * s];
  const speed = Math.sqrt(mu / axis) / (1 - e * c);
  const [u, v] = [-speed * s, speed * flat * c];
  const [cn, sn] = [Math.cos(near), Math.sin(near)];
  return { x: x * cn - y * sn, y: x * sn + y * cn, u: u * cn - v * sn, v: u * sn + v * cn };
}

/** The moon `days` on along its Kepler ellipse, by Gauss's f and g. */
function drift(moon: Moon, mu: number, days: number): void {
  const { x, y, u, v } = moon;
  const r = Math.sqrt(x * x + y * y);
  const axis = 1 / (2 / r - (u * u + v * v) / mu);
  const root = Math.sqrt(mu * axis);
  const pace = root / (axis * axis);
  const ec = 1 - r / axis;
  const es = (x * u + y * v) / root;
  let turn = pace * days;
  let [c, s] = [Math.cos(turn), Math.sin(turn)];
  for (let k = 0; k < 12; k++) {
    const miss = (turn - ec * s + es * (1 - c) - pace * days) / (1 - ec * c + es * s);
    turn -= miss;
    c = Math.cos(turn);
    s = Math.sin(turn);
    if (Math.abs(miss) < 1e-13) break;
  }
  const there = axis * (1 - ec * c + es * s);
  const f = 1 - (axis / r) * (1 - c);
  const g = days - (turn - s) / pace;
  const fd = (-root * s) / (there * r);
  const gd = 1 - (axis / there) * (1 - c);
  moon.x = f * x + g * u;
  moon.y = f * y + g * v;
  moon.u = fd * x + gd * u;
  moon.v = fd * y + gd * v;
}

/** What the ellipses leave out, for `days`: Jupiter's flattening, the other moons, and that they pull at Jupiter too. */
function kick(moons: readonly Moon[], jupiter: number, pulls: readonly number[], days: number): void {
  const squares = moons.map(({ x, y }) => x * x + y * y);
  const cubes = squares.map((square) => square * Math.sqrt(square));
  let fallsX = 0;
  let fallsY = 0;
  moons.forEach(({ x, y }, i) => {
    fallsX += (pulls[i] * x) / cubes[i];
    fallsY += (pulls[i] * y) / cubes[i];
  });
  const pushes = moons.map(({ x, y }, i) => {
    // Its own share of Jupiter's fall is in the ellipse already.
    const own = pulls[i] / cubes[i] - (1.5 * J2 * jupiter * RADIUS_KM * RADIUS_KM) / (squares[i] * cubes[i]);
    let ax = own * x - fallsX;
    let ay = own * y - fallsY;
    moons.forEach((other, j) => {
      if (j === i) return;
      const dx = other.x - x;
      const dy = other.y - y;
      const gap = dx * dx + dy * dy;
      const pull = pulls[j] / (gap * Math.sqrt(gap));
      ax += pull * dx;
      ay += pull * dy;
    });
    return [ax, ay] as const;
  });
  moons.forEach((moon, i) => {
    moon.u += days * pushes[i][0];
    moon.v += days * pushes[i][1];
  });
}

/** The mean longitude, degrees, up to full turns. */
function longitude({ x, y, u, v }: Moon, mu: number): number {
  const r = Math.sqrt(x * x + y * y);
  const axis = 1 / (2 / r - (u * u + v * v) / mu);
  const spin = x * v - y * u;
  const near = Math.atan2((-u * spin) / mu - y / r, (v * spin) / mu - x / r);
  const ec = 1 - r / axis;
  const es = (x * u + y * v) / Math.sqrt(mu * axis);
  return ((near + Math.atan2(es, ec) - es) * 180) / Math.PI;
}

/** Twelve years from the start the setup asks for. */
export function run(setup: Setup): Track {
  checkSetup(setup);
  const scale = DAY_S * DAY_S;
  const jupiter = GM_JUPITER * scale;
  const weights = GM_MOONS.map((gm) => jupiter + gm * scale);
  const pulls = GM_MOONS.map((gm) => (setup.pull ? gm * scale : 0));
  const starts = START.map(([axis, e, lam, near], i) =>
    i === 0
      ? [axis * (1 + setup.longer_percent / 100) ** (2 / 3), e, lam + setup.ahead_deg, near + setup.ahead_deg]
      : [axis, e, lam, near],
  );
  const moons = starts.map(([axis, e, lam, near], i) => placeOf(axis, e, lam, near, weights[i]));
  const rows = starts.map((start) => [start[2]]);
  const step = 1 / STEPS_DAY;
  for (let sample = 0; sample < RUN_DAYS / SAMPLE_DAYS; sample++) {
    for (let k = 0; k < SAMPLE_DAYS * STEPS_DAY; k++) {
      moons.forEach((moon, i) => drift(moon, weights[i], k ? step : step / 2));
      kick(moons, jupiter, pulls, step);
    }
    moons.forEach((moon, i) => {
      drift(moon, weights[i], step / 2);
      const due = rows[i][sample] + (360 * SAMPLE_DAYS) / LAPS_DAYS[i];
      const off = longitude(moon, weights[i]) - due;
      rows[i].push(due + off - 360 * Math.floor((off + 180) / 360));
    });
  }
  return { pull: setup.pull, io: rows[0], europa: rows[1], ganymede: rows[2] };
}

/** The moons on a day of the run, between two samples in proportion. */
export function sky(track: Track, day: number): Sky {
  if (!(day >= 0 && day <= RUN_DAYS)) throw new Error("the run has the days 0 to 4380");
  const k = Math.min(Math.floor(day / SAMPLE_DAYS), track.io.length - 2);
  const part = day / SAMPLE_DAYS - k;
  const between = (row: readonly number[]) => row[k] + part * (row[k + 1] - row[k]);
  const [io, europa, ganymede] = [between(track.io), between(track.europa), between(track.ganymede)];
  const inner = 2 * europa - io;
  const outer = 2 * ganymede - europa;
  const angle = outer - inner;
  return { io, europa, ganymede, inner, outer, angle, onlooker: inner + angle / 2 };
}

/** The angle between the meeting places at every sample, degrees. */
export function angles(track: Track): number[] {
  return track.io.map((io, k) => io - 3 * track.europa[k] + 2 * track.ganymede[k]);
}

/** One swing to and fro, days; a passage through the middle counts once the angle has gone half as far as it ever goes. */
function swing(offs: readonly number[]): number | null {
  const half = Math.max(...offs.map(Math.abs)) / 2;
  let side = 0;
  let crossed = 0;
  const passages: number[] = [];
  for (let k = 1; k < offs.length; k++) {
    const [before, now] = [offs[k - 1], offs[k]];
    if (before < 0 !== now < 0) crossed = SAMPLE_DAYS * (k - 1 + before / (before - now));
    if (Math.abs(now) >= half) {
      const here = now > 0 ? 1 : -1;
      if (side !== 0 && here !== side) passages.push(crossed);
      side = here;
    }
  }
  if (passages.length < 2) return null;
  return (2 * (passages[passages.length - 1] - passages[0])) / (passages.length - 1);
}

function outcomeOf(pull: boolean, lost: boolean, most: number): Outcome {
  if (!pull) return "alone";
  if (lost) return "lost";
  return most < IN_STEP_DEG ? "kept" : "swings";
}

/** The page's numbers for a whole run. */
export function figures(track: Track): MoonFigures {
  const all = angles(track);
  const lowest = Math.min(...all);
  const highest = Math.max(...all);
  const [io, europa, ganymede] = [track.io, track.europa, track.ganymede].map(
    (row) => (row[row.length - 1] - row[0]) / RUN_DAYS,
  );
  const lost = all.findIndex((angle) => !(angle > 0 && angle < 360));
  const outcome = outcomeOf(track.pull, lost >= 0, Math.max(highest - 180, 180 - lowest));
  return {
    io_days: 360 / io,
    europa_days: 360 / europa,
    ganymede_days: 360 / ganymede,
    lowest,
    highest,
    inner_rate: 2 * europa - io,
    outer_rate: 2 * ganymede - europa,
    swing_days: outcome === "swings" ? swing(all.map((angle) => angle - 180)) : null,
    lost_day: outcome === "lost" ? lost * SAMPLE_DAYS : null,
    outcome,
  };
}
