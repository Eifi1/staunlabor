/**
 * The load hangs still, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/input_shaping.py` — trolley and
 * load at any moment of the run, the swing that is left after the pushes, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing and the charts follow every slider, and the reader's own press sets the second push while the trolley runs. A
 * change to the model is made in Python first.
 */

const G = 9.81;
/** What each push adds, as a share of the trolley's speed in the end, by the number of pushes. */
const SHARES: readonly (readonly number[])[] = [[1], [0.5, 0.5], [0.25, 0.5, 0.25]];
const SWINGS_AFTER = 2.5;

/** The engine's `Setup`: the rope, m; the speed in the end, m/s; one, two or three pushes; the wait from one to the next, s. */
export interface Setup {
  rope_m: number;
  speed_m_s: number;
  pushes: number;
  wait_s: number;
}

/** The engine's `Moment`. */
interface Moment {
  t_s: number;
  made: number;
  trolley_m: number;
  trolley_m_s: number;
  ahead_m: number;
  load_m_s: number;
  parts_m: number[];
}

/** The engine's `Figures`. */
interface Figures {
  period_s: number;
  half_s: number;
  one_go_m: number;
  left_m: number;
  share: number;
  lean_deg: number;
  last_s: number;
  later_s: number;
  end_s: number;
}

function within(name: string, v: number, lowest: number, highest: number): void {
  if (!(Number.isFinite(v) && v >= lowest && v <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  within("rope_m", s.rope_m, 2, 12);
  within("speed_m_s", s.speed_m_s, 0.2, 2);
  if (![1, 2, 3].includes(s.pushes)) throw new Error("pushes must be 1, 2 or 3");
  within("wait_s", s.wait_s, 0, 5);
}

/** The moment `tS` after the first push; before it everything stands still. */
export function at(s: Setup, tS: number): Moment {
  checkSetup(s);
  if (!Number.isFinite(tS)) throw new Error("t_s must be a number");
  const omega = Math.sqrt(G / s.rope_m);
  let [made, way, speed, swing] = [0, 0, 0, 0];
  const parts = SHARES[s.pushes - 1].map((share, k) => {
    const since = tS - k * s.wait_s;
    if (since < 0) return 0;
    const step = share * s.speed_m_s;
    made += 1;
    way += step * since;
    speed += step;
    swing -= step * Math.cos(omega * since);
    return 0 - (step / omega) * Math.sin(omega * since);
  });
  return {
    t_s: tS,
    made,
    trolley_m: way,
    trolley_m_s: speed,
    ahead_m: parts.reduce((sum, part) => sum + part, 0),
    load_m_s: speed + swing,
    parts_m: parts,
  };
}

/** What is left of one push's swing after `pushes` pushes, `swings` whole swings from each to the next. */
export function leftShare(pushes: number, swings: number): number {
  const turn = 2 * Math.PI * swings;
  const shares = SHARES[pushes - 1];
  return Math.hypot(
    shares.reduce((sum, a, k) => sum + a * Math.cos(k * turn), 0),
    shares.reduce((sum, a, k) => sum + a * Math.sin(k * turn), 0),
  );
}

/** The page's numbers of `s`. */
export function figures(s: Setup): Figures {
  checkSetup(s);
  const omega = Math.sqrt(G / s.rope_m);
  const period = (2 * Math.PI) / omega;
  const oneGo = s.speed_m_s / omega;
  const share = leftShare(s.pushes, s.wait_s / period);
  const last = (s.pushes - 1) * s.wait_s;
  return {
    period_s: period,
    half_s: period / 2,
    one_go_m: oneGo,
    left_m: share * oneGo,
    share,
    lean_deg: (Math.asin((share * oneGo) / s.rope_m) * 180) / Math.PI,
    last_s: last,
    later_s: SHARES[s.pushes - 1].reduce((sum, a, k) => sum + a * k * s.wait_s, 0),
    end_s: last + SWINGS_AFTER * period,
  };
}
