/**
 * The two equal balls, one of which does not bounce: the browser's port of the engine's `happy_sad_ball.py`, held to it by `simulate.test.ts`
 * (`simulate/cases/deadball.json`). What the model is and what it leaves out stands there.
 */

/** Standard gravity, m/s². */
const G0 = 9.80665;
/** The strings' length and the block's height, m. */
export const STRING_M = 0.3;
export const BLOCK_M = 0.2;
/** Kilograms in a cubic metre of the balls, for their drawn size. */
const DENSITY = 1320;
const DROP_CM = [2, 30] as const;
const BALL_G = [10, 60] as const;
const WIDTH_CM = [2, 7] as const;
const BLOCK_G = [200, 1000] as const;
const LIVE = [0.3, 1] as const;
const DEAD = [0, 0.3] as const;
/** The film's step, s, and the most steps it follows a block that all but balances on its edge. */
export const STEP_S = 1 / 240;
const STEPS = 1200;

/** The two balls: the one that springs back and the one that does not. */
export type Ball = "live" | "dead";

/** The engine's `Setup`: the start's height, a ball's and a block's mass, the block's width, and the two bounces. */
export interface Setup {
  drop_cm: number;
  ball_g: number;
  width_cm: number;
  block_g: number;
  live: number;
  dead: number;
}

/** The engine's `Hit`: what one ball does. */
export interface Hit {
  push_mns: number;
  after_m_s: number;
  rate: number;
  tips: boolean;
  needed_cm: number;
  ball_pct: number;
  block_pct: number;
  lost_pct: number;
}

/** The engine's `DeadballFigures`. */
export interface DeadballFigures {
  speed_m_s: number;
  before_mns: number;
  strike_cm: number;
  answers_g: number;
  tip_rate: number;
  tip_mj: number;
  radius_cm: number;
  push_ratio: number;
  drop_ratio: number;
  live: Hit;
  dead: Hit;
}

/** The engine's `Film`: the ball's angle and the block's tilt every `STEP_S`, and the step of the hit. */
export interface Film {
  hit: number;
  ball: number[];
  block: number[];
}

/** The engine's refusals. */
function checkSetup(setup: Setup): void {
  for (const [name, [least, most]] of [
    ["drop_cm", DROP_CM],
    ["ball_g", BALL_G],
    ["width_cm", WIDTH_CM],
    ["block_g", BLOCK_G],
    ["live", LIVE],
    ["dead", DEAD],
  ] as const) {
    if (!(setup[name] >= least && setup[name] <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

/** The page's numbers for `setup`. */
export function figures(setup: Setup): DeadballFigures {
  checkSetup(setup);
  const [m, big] = [setup.ball_g / 1000, setup.block_g / 1000];
  const [width, drop] = [setup.width_cm / 100, setup.drop_cm / 100];
  const square = BLOCK_M ** 2 + width ** 2;
  const inertia = (big * square) / 3;
  const strike = (2 * square) / (3 * BLOCK_M);
  const answers = inertia / strike ** 2;
  const speed = Math.sqrt(2 * G0 * drop);
  const lift = width ** 2 / (2 * (Math.sqrt(square) + BLOCK_M));
  const tipJ = big * G0 * lift;
  const tipRate = Math.sqrt((2 * tipJ) / inertia);

  const hit = (e: number): Hit => {
    const push = ((1 + e) * speed * m * answers) / (m + answers);
    const after = speed - push / m;
    const rate = (push * strike) / inertia;
    return {
      push_mns: 1000 * push,
      after_m_s: after,
      rate,
      tips: rate > tipRate,
      needed_cm: setup.drop_cm * (tipRate / rate) ** 2,
      ball_pct: 100 * (after / speed) ** 2,
      block_pct: (100 * inertia * rate ** 2) / (m * speed ** 2),
      lost_pct: (100 * (1 - e ** 2) * answers) / (m + answers),
    };
  };

  return {
    speed_m_s: speed,
    before_mns: 1000 * m * speed,
    strike_cm: 100 * strike,
    answers_g: 1000 * answers,
    tip_rate: tipRate,
    tip_mj: 1000 * tipJ,
    radius_cm: 100 * ((3 * m) / (4 * Math.PI * DENSITY)) ** (1 / 3),
    push_ratio: (1 + setup.live) / (1 + setup.dead),
    drop_ratio: ((1 + setup.live) / (1 + setup.dead)) ** 2,
    live: hit(setup.live),
    dead: hit(setup.dead),
  };
}

/** One Runge-Kutta step of `angle'' = pull(angle)`. */
function step(angle: number, rate: number, pull: (angle: number) => number): [number, number] {
  const a1 = pull(angle);
  const r2 = rate + (STEP_S / 2) * a1;
  const a2 = pull(angle + (STEP_S / 2) * rate);
  const r3 = rate + (STEP_S / 2) * a2;
  const a3 = pull(angle + (STEP_S / 2) * r2);
  const r4 = rate + STEP_S * a3;
  const a4 = pull(angle + STEP_S * r3);
  return [angle + (STEP_S / 6) * (rate + 2 * r2 + 2 * r3 + r4), rate + (STEP_S / 6) * (a1 + 2 * a2 + 2 * a3 + a4)];
}

/** A ball's angles from its lowest point, passed at `speed`, out to where it turns. */
function swing(speed: number): number[] {
  const angles = [0];
  const pull = (a: number) => (-G0 / STRING_M) * Math.sin(a);
  let [angle, rate] = step(0, speed / STRING_M, pull);
  while (rate > 0) {
    angles.push(angle);
    [angle, rate] = step(angle, rate, pull);
  }
  angles.push(Math.acos(1 - speed ** 2 / (2 * G0 * STRING_M)));
  return angles;
}

/** A block's tilt after the hit, until it stands again or lies. */
function tiltOf(start: number, widthM: number): number[] {
  const half = Math.hypot(BLOCK_M, widthM) / 2;
  const lean = Math.atan2(widthM, BLOCK_M);
  const pull = (a: number) => ((-3 * G0) / (4 * half)) * Math.sin(lean - a);
  const tilts = [0];
  let [tilt, rate] = [0, start];
  while (tilts.length < STEPS) {
    [tilt, rate] = step(tilt, rate, pull);
    if (tilt <= 0 || tilt >= Math.PI / 2) {
      tilts.push(tilt <= 0 ? 0 : Math.PI / 2);
      break;
    }
    tilts.push(tilt);
  }
  return tilts;
}

const padded = (list: number[], length: number) => [
  ...list,
  ...Array.from({ length: length - list.length }, () => list[list.length - 1]),
];

/** The angle at which a ball touches the face of a block tilted by `tilt`, at the height of the hit. */
function touching(tilt: number, strikeM: number): number {
  const out = tilt < Math.PI / 2 ? (strikeM * Math.tan(tilt)) / STRING_M : 1;
  return Math.asin(Math.min(1, out));
}

/** The swing, the hit and what follows for one of the balls. */
export function film(setup: Setup, ball: Ball): Film {
  const f = figures(setup);
  const own = f[ball];
  const before = swing(f.speed_m_s)
    .reverse()
    .map((a) => -a);
  const out = swing(Math.abs(own.after_m_s));
  const after = own.after_m_s <= 0 ? out.map((a) => -a) : [...out, ...out.slice(0, -1).reverse()];
  const tilts = tiltOf(own.rate, setup.width_cm / 100);
  const most = Math.max(after.length, tilts.length);
  const block = padded(tilts, most);
  const held = padded(after, most).map((angle, i) => Math.min(angle, touching(block[i], f.strike_cm / 100)));
  const hit = before.length - 1;
  return {
    hit,
    ball: [...before, ...held.slice(1)],
    block: [...Array.from({ length: hit }, () => 0), ...block],
  };
}
