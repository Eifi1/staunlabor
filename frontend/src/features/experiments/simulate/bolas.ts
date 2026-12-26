/**
 * The bola round a post, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/bolas_wrap.py`, held to it by `simulate.test.ts`: what the cord leaves of each
 * ball's speed, what becomes of the ball, where it is at any moment, and the page's figures.
 *
 * Why here: the three balls are drawn at every frame and answer the sliders at once. Closed forms, no time loop. Not ported:
 * the page's start, which comes with the defaults. A change to the model is made in Python first.
 */

export const SPEED_M_S = [5, 25] as const;
export const SPIN_S = [0, 4] as const;
export const CORD_M = [0.6, 1.5] as const;
export const POST_M = [0.03, 0.15] as const;
export const ANGLE_DEG = [0, 120] as const;
export const BALLS = 3;
export const BALL_M = 0.035;
const STILL_M_S = 0.01;
export const LONGEST_S = 4;
const APPROACH = 1.4;
const G0 = 9.80665;

/** The engine's `Setup`: the flight, the turns a second, the cord, the post's radius, the first cord's angle. */
export interface Setup {
  speed_m_s: number;
  spin_s: number;
  cord_m: number;
  post_m: number;
  angle_deg: number;
}

/** The engine's `Ball`: what the cord leaves and takes, what becomes of it, and when. */
export interface Ball {
  across_m_s: number;
  along_m_s: number;
  fate: "winds" | "strikes" | "hangs";
  taut_s: number;
  wound_s: number | null;
  sags: boolean;
}

/** The engine's `Place`: a ball at one moment, where its cord ends, the free cord and the turns so far. */
export interface Place {
  x: number;
  y: number;
  foot_x: number;
  foot_y: number;
  phase: "flies" | "slack" | "winds" | "rests";
  free_m: number;
  turns: number;
}

/** The engine's `BolasFigures`. */
export interface BolasFigures {
  balls: Ball[];
  left: number;
  right: number;
  wound: number;
  turns: number;
  quicker: number;
  half_time: number;
  kept: number;
  run_s: number;
  before_s: number;
}

function between(value: number, [low, high]: readonly [number, number], says: string): void {
  if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(says);
}

/** The engine's bounds, which its `Setup` checks as it is made. */
function checkSetup(setup: Setup): void {
  between(setup.speed_m_s, SPEED_M_S, "the bola flies at 5 to 25 m/s");
  between(setup.spin_s, SPIN_S, "the balls turn 0 to 4 times a second");
  between(setup.cord_m, CORD_M, "a cord is 0.6 to 1.5 m long");
  between(setup.post_m, POST_M, "the post's radius is 3 to 15 cm");
  between(setup.angle_deg, ANGLE_DEG, "the first cord's angle is 0 to 120 degrees");
}

/** `√(b·(2·a + b))`: the free cord when a ball of radius `b` touches the post. */
function lastM(setup: Setup): number {
  return Math.sqrt(BALL_M * (2 * setup.post_m + BALL_M));
}

/** φ of cord `k` as the knot strikes, radians. */
function angle(setup: Setup, k: number): number {
  return (setup.angle_deg * Math.PI) / 180 + (k * 2 * Math.PI) / BALLS;
}

/** What becomes of ball `k` of the three. */
function ball(setup: Setup, k: number): Ball {
  const { cord_m: cord, post_m: post } = setup;
  const phi = angle(setup, k);
  const across = 2 * Math.PI * setup.spin_s * cord - setup.speed_m_s * Math.sin(phi);
  const along = setup.speed_m_s * Math.cos(phi);
  const fast2 = across ** 2 + along ** 2;
  const met = { across_m_s: across, along_m_s: along, wound_s: null, sags: false };
  // Places are drawn √(ℓ² + a²)/ℓ as far out as the cord is long; so the touching distance is scaled back.
  const touch = ((post + BALL_M) * cord) / Math.hypot(cord, post);
  const passes = fast2 > 0 ? (cord * Math.abs(across)) / Math.sqrt(fast2) : cord;
  if (along < 0 && passes < touch) {
    const way = (cord * -along) / Math.sqrt(fast2) - Math.sqrt(touch ** 2 - passes ** 2);
    return { ...met, fate: "strikes", taut_s: way / Math.sqrt(fast2) };
  }
  if (Math.abs(across) < STILL_M_S) return { ...met, fate: "hangs", taut_s: 0 };
  const taut = along < 0 ? (2 * cord * -along) / fast2 : 0;
  const winding = (cord ** 2 - lastM(setup) ** 2) / (2 * post * Math.abs(across));
  return { ...met, fate: "winds", taut_s: taut, wound_s: taut + winding, sags: across ** 2 / cord < G0 };
}

/** Ball `k`, `seconds` after the knot strikes the post (before it: less than naught). */
export function place(setup: Setup, k: number, seconds: number): Place {
  if (!Number.isFinite(seconds)) throw new Error("the time is a number");
  const { cord_m: cord, post_m: post } = setup;
  const fate = ball(setup, k);
  const out = Math.hypot(cord, post);
  const phi = angle(setup, k);
  if (seconds < 0) {
    const knot = setup.speed_m_s * seconds;
    const now = phi + 2 * Math.PI * setup.spin_s * seconds;
    const [x, y] = [knot + out * Math.cos(now), out * Math.sin(now)];
    return { x, y, foot_x: knot, foot_y: 0, phase: "flies", free_m: cord, turns: 0 };
  }
  // The straight way with a slack cord, stretched as the places are.
  const slack = (Math.min(seconds, fate.taut_s) * out) / cord;
  const round = 2 * Math.PI * setup.spin_s * cord;
  const x = out * Math.cos(phi) + slack * setup.speed_m_s - slack * round * Math.sin(phi);
  const y = out * Math.sin(phi) + slack * round * Math.cos(phi);
  if (fate.wound_s === null || seconds < fate.taut_s) {
    return { x, y, foot_x: 0, foot_y: 0, phase: seconds < fate.taut_s ? "slack" : "rests", free_m: cord, turns: 0 };
  }
  const way = fate.across_m_s < 0 ? -1 : 1;
  const rests = seconds >= fate.wound_s;
  const wound = 2 * post * Math.abs(fate.across_m_s) * (seconds - fate.taut_s);
  const free = rests ? lastM(setup) : Math.sqrt(cord ** 2 - wound);
  // The cord's own direction: ahead of the ball's by atan(a/ℓ) at first, and round by the arc of cord wound up.
  const turned = (cord - free) / post;
  const points = Math.atan2(y, x) + way * (Math.atan2(post, cord) + turned);
  const [footX, footY] = [way * post * Math.sin(points), -way * post * Math.cos(points)];
  return {
    x: footX + free * Math.cos(points),
    y: footY + free * Math.sin(points),
    foot_x: footX,
    foot_y: footY,
    phase: rests ? "rests" : "winds",
    free_m: free,
    turns: (way * turned) / (2 * Math.PI),
  };
}

/** The page's numbers for a whole run. */
export function figures(setup: Setup): BolasFigures {
  checkSetup(setup);
  const balls = Array.from({ length: BALLS }, (_, k) => ball(setup, k));
  const cord = setup.cord_m;
  const last = lastM(setup);
  const run = Math.min(LONGEST_S, Math.max(...balls.map((b) => b.wound_s ?? b.taut_s)));
  const middle = (cord + last) / 2;
  const before = balls.reduce((sum, b) => sum + b.across_m_s ** 2 + b.along_m_s ** 2, 0);
  return {
    balls,
    left: balls.filter((b) => b.fate === "winds" && b.across_m_s > 0).length,
    right: balls.filter((b) => b.fate === "winds" && b.across_m_s < 0).length,
    wound: balls.filter((b) => b.wound_s !== null && b.wound_s <= run).length,
    turns: (cord - last) / (2 * Math.PI * setup.post_m),
    quicker: cord / last,
    half_time: (cord ** 2 - middle ** 2) / (cord ** 2 - last ** 2),
    kept: balls.reduce((sum, b) => sum + b.across_m_s ** 2, 0) / before,
    run_s: run,
    before_s: (APPROACH * cord) / setup.speed_m_s,
  };
}
