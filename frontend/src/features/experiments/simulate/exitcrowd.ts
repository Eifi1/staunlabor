/**
 * The crowd at a door in the browser: a port of `backend/staunlabor/domain/experiments/crowd_flow.py`, D. Helbing, I. Farkas and
 * T. Vicsek's model of 2000 with their numbers, its two surveys and the drill's figures, held to it by `simulate.test.ts`.
 *
 * Why here: 120 people are drawn at 60 frames a second, eight of their seconds in one of the reader's. A crowd is chaotic, so every
 * line does its products and sums in the engine's order, and the exponential is the engine's own, made of products: the two agree to
 * the last bit, and one crowd has one time. A change to the model is made in Python first.
 */

export type Pillar = "none" | "middle" | "aside";
export type Drill = "calm" | "pushing";

const MASS_KG = 80;
const SETTLE_S = 0.5;
const PUSH_N = 2000;
const REACH_M = 0.08;
const SQUEEZE_N_M = 1.2e5;
const RUB_KG_M_S = 2.4e5;
const RADIUS_M = [0.25, 0.35] as const;

export const PEOPLE = 120;
export const ROOM_M = 10;
export const DOOR_M = 1;
export const PILLAR_RADIUS_M = 0.3;
const ASIDE_M: Readonly<Record<Pillar, number>> = { none: 0, middle: 0, aside: 0.4 };
export const PILLARS: readonly Pillar[] = ["none", "middle", "aside"];
export const PACE_M_S = [1, 5] as const;
export const GAP_M = [0.8, 1.5] as const;

export const STEP_S = 0.002;
const SHUT_S = 60;
const FEEL_M = 0.4;
const LOOK_STEPS = 20;
const SPARE_M = 0.2;
const ROW_M = 0.75;
const JITTER_M = 0.1;
const FIRST_M = 2.5;
export const GONE_M = 1.5;

/** The settings surveyed, and the seconds until the last of ten crowds (seeds 1 to 10) was out; `null` where the door shut. */
export const PACES = [1, 1.5, 2, 2.5, 3, 3.5, 4, 5] as const;
export const GAPS = [0.8, 1, 1.2, 1.5] as const;
export const RUSH_M_S = 4;
export const PACE_TIMES_S: readonly (readonly (number | null)[])[] = [
  [148.534, 141.512, 159.318, 164.678, 148.542, 159.356, 152.944, 154.268, 149.922, 139.21],
  [105.8, 99.812, 107.382, 107.34, 97.214, 106.298, 104.024, 103.254, 101.188, 104.292],
  [81.894, 84.574, 85.726, 86.69, 87.986, 90.784, 87.322, 77.094, 84.108, 83.136],
  [85.424, 83.346, 85.826, 85.018, 97.578, 81.744, 86.166, 81.536, 86.752, 96.02],
  [90.186, 88.622, 86.492, 99.456, 89.034, 85.914, 84.134, 86.532, 89.792, 89.702],
  [84.982, 90.998, 92.494, 94.486, 88.226, 90.212, 99.408, 83.68, 95.436, 91.944],
  [91.246, 93.676, 99.344, 90.154, 90.546, 93.81, 107.938, 79.146, 99.704, 93.552],
  [95.014, 95.474, 103.916, 90.868, 106.138, 107.012, 90.074, 107.206, 106.964, 98.336],
];
export const PILLAR_TIMES_S: Readonly<Record<"middle" | "aside", readonly (readonly (number | null)[])[]>> = {
  middle: [
    [78.878, 87.706, 83.226, 86.58, 74.176, 82.896, 78.954, 83.75, 91.322, 95.998],
    [109.944, 139.346, 113.468, null, 115.778, 137.086, null, 120.03, 113.148, 132.766],
    [86.656, 97.868, 94.054, 94.418, 92.242, 96.658, 96.426, 87.32, 94.538, 88.674],
    [86.912, 89.584, 102.208, 90.052, 91.65, 101.956, 94.116, 92.29, 94.88, 102.252],
  ],
  aside: [
    [101.682, null, 111.994, 79.68, 90.366, 90.698, 109.272, 105.742, 110.896, 100.232],
    [85.812, 97.236, 102.936, 80.19, 98.026, 93.298, 102.202, 106.706, 87.754, 80.728],
    [84.082, 101.634, 100.422, 98.312, 85.598, 83.828, 101.094, 77.71, 91.464, 89.44],
    [93.138, 87.946, 101.098, 89.548, 92.916, 102.888, 105.518, 92.48, 92.238, 93.992],
  ],
};

const DRILL_PEOPLE = 85;
const DRILLS_S: Readonly<Record<Drill, readonly [number, number]>> = { calm: [0.32, 0.05], pushing: [0.38, 0.04] };

/** The engine's `Setup`: the pace everyone wants, the pillar, the space between it and the door's line, and the crowd's seed. */
export interface Setup {
  pace_m_s: number;
  pillar: Pillar;
  gap_m: number;
  seed: number;
}

/** The engine's `Crowd`: places, speeds and radii, the load on each, who went out when, who is drawn and who is near whom. */
export interface Crowd {
  x: number[];
  y: number[];
  vx: number[];
  vy: number[];
  r: number[];
  load: number[];
  steps: number;
  out_s: number[];
  out: boolean[];
  here: number[];
  pairs: number[];
}

type Point = readonly [number, number];
type Thing = readonly [number, number, number];

function check({ pace_m_s, pillar, gap_m, seed }: Setup) {
  if (!(pace_m_s >= PACE_M_S[0] && pace_m_s <= PACE_M_S[1])) throw new RangeError("the pace is 1 to 5 m/s");
  if (!PILLARS.includes(pillar)) throw new RangeError(`the pillar is one of ${PILLARS.join(", ")}`);
  if (!(gap_m >= GAP_M[0] && gap_m <= GAP_M[1])) throw new RangeError("the pillar stands 0.8 to 1.5 m before the door");
  if (!(seed >= 0 && seed < 2 ** 32)) throw new RangeError("the seed is 0 to 2^32 - 1");
}

/** Mulberry32's first `count` numbers from `seed`, in [0, 1). */
function draws(seed: number, count: number): number[] {
  let state = seed >>> 0;
  return Array.from({ length: count }, () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  });
}

/** The crowd before anyone moves: in rows, each a little out of line. */
export function start(setup: Setup): Crowd {
  check(setup);
  const lots = draws(setup.seed, 3 * PEOPLE);
  const across = Math.floor(ROOM_M / ROW_M);
  const everyone = Array.from({ length: PEOPLE }, (_, i) => i);
  const still = () => everyone.map(() => 0);
  return {
    x: everyone.map((i) => -FIRST_M - Math.floor(i / across) * ROW_M + (lots[3 * i] - 0.5) * JITTER_M),
    y: everyone.map((i) => ((i % across) - (across - 1) / 2) * ROW_M + (lots[3 * i + 1] - 0.5) * JITTER_M),
    vx: still(),
    vy: still(),
    r: everyone.map((i) => RADIUS_M[0] + (RADIUS_M[1] - RADIUS_M[0]) * lots[3 * i + 2]),
    load: still(),
    steps: 0,
    out_s: [],
    out: everyone.map(() => false),
    here: everyone,
    pairs: [],
  };
}

/** e^u to six digits for the u of this model, from products alone, as the engine has it. */
function exp(u: number): number {
  const t = u / 64;
  let p = 1 + t * (1 + (t / 2) * (1 + (t / 3) * (1 + t / 4)));
  p *= p;
  p *= p;
  p *= p;
  p *= p;
  p *= p;
  return p * p;
}

/** The push apart, newtons, of two whose bodies overlap by so much; below naught they stand apart. */
function pushN(overlapM: number): number {
  const push = PUSH_N * exp(overlapM / REACH_M);
  return overlapM > 0 ? push + SQUEEZE_N_M * overlapM : push;
}

/** The pillar's middle, or `null` without one. */
export function pillarAt({ pillar, gap_m }: Setup): Point | null {
  return pillar === "none" ? null : [-gap_m - PILLAR_RADIUS_M, ASIDE_M[pillar]];
}

/** Which way someone wants to go: to the nearest point of the door his shoulders fit through, past the pillar where it is in the way. */
function aim(x: number, y: number, r: number, pillar: Point | null): Point {
  if (x >= 0) return [1, 0];
  const room = DOOR_M / 2 - r;
  let dx = -x;
  let dy = Math.min(room, Math.max(-room, y)) - y;
  let d = Math.sqrt(dx * dx + dy * dy);
  dx /= d;
  dy /= d;
  if (pillar === null) return [dx, dy];
  const px = pillar[0] - x;
  const py = pillar[1] - y;
  const ahead = px * dx + py * dy;
  const side = dx * py - dy * px;
  const need = PILLAR_RADIUS_M + r;
  if (!(ahead > 0 && ahead < d && side > -need && side < need)) return [dx, dy];
  const past = side >= 0 ? -need : need;
  const gx = px - past * dy;
  const gy = py + past * dx;
  d = Math.sqrt(gx * gx + gy * gy);
  return [gx / d, gy / d];
}

/** The nearest points of the walls someone can feel, and the pillar: x, y and radius. */
function things(x: number, y: number, r: number, pillar: Point | null): Thing[] {
  const feel = r + FEEL_M;
  const near: Thing[] = [];
  if (x > -feel && x < feel) near.push([0, Math.max(DOOR_M / 2, y), 0], [0, Math.min(-DOOR_M / 2, y), 0]);
  if (x < 0 && y > ROOM_M / 2 - feel) near.push([x, ROOM_M / 2, 0]);
  if (x < 0 && y < feel - ROOM_M / 2) near.push([x, -ROOM_M / 2, 0]);
  if (pillar !== null) near.push([pillar[0], pillar[1], PILLAR_RADIUS_M]);
  return near;
}

/** The force on person `i` from the wish to get on, the walls and the pillar, and the sum of the pushes among it. */
function alone(crowd: Crowd, pace: number, i: number, pillar: Point | null): Thing {
  const [x, y, vx, vy, r] = [crowd.x[i], crowd.y[i], crowd.vx[i], crowd.vy[i], crowd.r[i]];
  const [gx, gy] = aim(x, y, r, pillar);
  let fx = (MASS_KG * (pace * gx - vx)) / SETTLE_S;
  let fy = (MASS_KG * (pace * gy - vy)) / SETTLE_S;
  let load = 0;
  for (const [tx, ty, size] of things(x, y, r, pillar)) {
    let dx = x - tx;
    let dy = y - ty;
    const d = Math.sqrt(dx * dx + dy * dy);
    const over = r + size - d;
    if (over < -FEEL_M) continue;
    dx /= d;
    dy /= d;
    const push = pushN(over);
    load += push;
    const rub = over > 0 ? RUB_KG_M_S * over * (vy * dx - vx * dy) : 0;
    fx += push * dx + rub * dy;
    fy += push * dy - rub * dx;
  }
  return [fx, fy, load];
}

/** Who is still here, and who is near whom: two places in `pairs` for each pair. */
function look(crowd: Crowd) {
  const { x, y, r } = crowd;
  crowd.here = crowd.here.filter((i) => x[i] < GONE_M);
  crowd.pairs = [];
  crowd.here.forEach((i, at) => {
    for (let k = at + 1; k < crowd.here.length; k += 1) {
      const j = crowd.here[k];
      const dx = x[i] - x[j];
      const dy = y[i] - y[j];
      const reach = r[i] + r[j] + FEEL_M + SPARE_M;
      if (dx * dx + dy * dy < reach * reach) crowd.pairs.push(i, j);
    }
  });
}

/** The forces between all who are near each other, added to `fx`, `fy` and `load`. */
function together({ x, y, vx, vy, r, pairs }: Crowd, fx: number[], fy: number[], load: number[]) {
  for (let k = 0; k < pairs.length; k += 2) {
    const i = pairs[k];
    const j = pairs[k + 1];
    let dx = x[i] - x[j];
    let dy = y[i] - y[j];
    const d = Math.sqrt(dx * dx + dy * dy);
    const over = r[i] + r[j] - d;
    if (over < -FEEL_M) continue;
    dx /= d;
    dy /= d;
    const push = pushN(over);
    const rub = over > 0 ? RUB_KG_M_S * over * ((vy[j] - vy[i]) * dx - (vx[j] - vx[i]) * dy) : 0;
    const ax = push * dx - rub * dy;
    const ay = push * dy + rub * dx;
    fx[i] += ax;
    fy[i] += ay;
    fx[j] -= ax;
    fy[j] -= ay;
    load[i] += push;
    load[j] += push;
  }
}

/** Two milliseconds: every force, then the speeds, then the places. */
function step(crowd: Crowd, pace: number, pillar: Point | null) {
  if (crowd.steps % LOOK_STEPS === 0) look(crowd);
  const { x, y, vx, vy, r, here } = crowd;
  const fx = x.map(() => 0);
  const fy = x.map(() => 0);
  const load = x.map(() => 0);
  for (const i of here) [fx[i], fy[i], load[i]] = alone(crowd, pace, i, pillar);
  together(crowd, fx, fy, load);
  crowd.steps += 1;
  for (const i of here) {
    vx[i] += (fx[i] / MASS_KG) * STEP_S;
    vy[i] += (fy[i] / MASS_KG) * STEP_S;
    x[i] += vx[i] * STEP_S;
    y[i] += vy[i] * STEP_S;
    crowd.load[i] = load[i] / (2 * Math.PI * r[i]);
    if (x[i] > 0 && !crowd.out[i]) {
      crowd.out[i] = true;
      crowd.out_s.push(crowd.steps * STEP_S);
    }
  }
}

/** Whether the run has ended: everyone `out`, or the door `shut`, nobody through for a minute. */
export function over(crowd: Crowd): "out" | "shut" | null {
  if (crowd.out_s.length === PEOPLE) return "out";
  const last = crowd.out_s.at(-1) ?? 0;
  return crowd.steps * STEP_S - last >= SHUT_S ? "shut" : null;
}

/** The crowd `steps` steps on, or fewer if the run ends; the one given stays as it is, where the engine changes it in place. */
export function advance(before: Crowd, setup: Setup, steps: number): Crowd {
  check(setup);
  const crowd: Crowd = {
    ...before,
    x: [...before.x],
    y: [...before.y],
    vx: [...before.vx],
    vy: [...before.vy],
    load: [...before.load],
    out_s: [...before.out_s],
    out: [...before.out],
  };
  const pillar = pillarAt(setup);
  for (let k = 0; k < steps && over(crowd) === null; k += 1) step(crowd, setup.pace_m_s, pillar);
  return crowd;
}

/** The longest time nobody went out since the first one did, s; the wait still running at `now` counts. */
export function longestS(out: readonly number[], now: number): number {
  return [...out, now].reduce((most, t, i) => (i ? Math.max(most, t - out[i - 1]) : 0), 0);
}

/** The engine's `Figures`: one person's drive, N, the space it leaves between two, m, and how many in a row make two touch. */
export interface Figures {
  drive_n: number;
  space_m: number;
  row: number;
}

export function figures(pace: number): Figures {
  const drive = (MASS_KG * pace) / SETTLE_S;
  return { drive_n: drive, space_m: REACH_M * Math.log(PUSH_N / drive), row: Math.ceil(PUSH_N / drive) };
}

/** The engine's `Survey`: how many of ten crowds got out, and their times' mean and scatter, s. */
export interface Survey {
  out: number;
  mean_s: number | null;
  scatter_s: number | null;
}

export function survey(times: readonly (number | null)[]): Survey {
  const done = times.filter((t) => t !== null);
  if (done.length < 2) return { out: done.length, mean_s: null, scatter_s: null };
  const mean = done.reduce((sum, t) => sum + t, 0) / done.length;
  const squares = done.reduce((sum, t) => sum + (t - mean) ** 2, 0);
  return { out: done.length, mean_s: mean, scatter_s: Math.sqrt(squares / (done.length - 1)) };
}

/** How long the drill's 85 students take at its mean, and the half-width of the interval, s. */
export function drillS(way: Drill): readonly [number, number] {
  const [each, half] = DRILLS_S[way];
  return [DRILL_PEOPLE * each, DRILL_PEOPLE * half];
}
