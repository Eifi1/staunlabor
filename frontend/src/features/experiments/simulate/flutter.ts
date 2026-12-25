/**
 * The bridge that twisted, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/bridge_flutter.py` (what the air feeds into the twist or takes out of it, the
 * critical wind, the twist a while later, the swirls the drawing shows and the page's figures), held to it by
 * `simulate.test.ts`.
 *
 * Why here: the deck swings frame by frame and the figures follow the sliders at once. A change to the
 * model is made in Python first.
 */

export const WIDTH_M = 11.89;
const TWIST_HZ = 0.2;
export const DEPTH_M = 2.4384;
const CURVE = [
  [0.0, 0.0],
  [0.5, -0.017],
  [1.0, -0.024],
  [1.6, -0.015],
  [2.1, 0.0],
  [3.2, 0.043],
  [3.5, 0.072],
  [4.3, 0.145],
  [5.15, 0.217],
  [5.75, 0.29],
] as const;
export const START_RAD = (2 * Math.PI) / 180;
export const MOST_RAD = 0.7;
export const WINDS_M_S = [0.0, 28.0] as const;
export const DAMPINGS = [0.002, 0.02] as const;
export const STIFFNESSES = [0.5, 10.0] as const;

const INERTIA_KGM = 177_730.0;
const AIR_KG_M3 = 1.23;
const STROUHAL = 0.11;
export const LEAST_RAD = (0.5 * Math.PI) / 180;
const STEADY = 1e-5;
const DRIFT = 0.25;
const SWIRLS = 2;
const AIR_SHARE = (AIR_KG_M3 * WIDTH_M ** 4) / (2 * INERTIA_KGM);
const TURN = 2 * Math.PI;

/** The engine's `Deck`: the wind, the deck's own damping and its stiffness, times the old bridge's. */
export interface Deck {
  wind_m_s: number;
  damping: number;
  stiffness: number;
}

/** The engine's `Twist`: how far the deck swings to either side, and where in its swing it is, rad. */
export interface Twist {
  size: number;
  phase: number;
}

/** The engine's `Swirl`. */
export interface Swirl {
  above: boolean;
  along: number;
}

/** The engine's `FlutterFigures`. */
export interface FlutterFigures {
  reduced: number;
  beat_hz: number;
  fed: number;
  net: number;
  double_s: number | null;
  reach_s: number | null;
  critical_m_s: number;
  beyond: boolean;
  shed_hz: number;
  in_time_m_s: number;
}

const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;

/** The engine's `Deck.__post_init__`: the same bounds, the same refusals. */
function checkDeck(deck: Deck): void {
  if (!within(deck.wind_m_s, WINDS_M_S)) throw new Error("the wind blows at 0 to 28 m/s");
  if (!within(deck.damping, DAMPINGS)) throw new Error("the deck's own damping is 0.002 to 0.02");
  if (!within(deck.stiffness, STIFFNESSES)) throw new Error("the deck is 0.5 to 10 times as stiff as the old one");
}

function measured(reduced: number): number {
  for (let i = 1; i < CURVE.length; i += 1) {
    const [x0, y0] = CURVE[i - 1];
    const [x1, y1] = CURVE[i];
    if (reduced <= x1) return y0 + ((y1 - y0) * (reduced - x0)) / (x1 - x0);
  }
  return CURVE[CURVE.length - 1][1];
}

function critical(damping: number): number {
  const wanted = damping / AIR_SHARE;
  const i = CURVE.findIndex(([, y], at) => at > 0 && wanted <= y);
  const [x0, y0] = CURVE[i - 1];
  const [x1, y1] = CURVE[i];
  return x0 + ((x1 - x0) * (wanted - y0)) / (y1 - y0);
}

export function figures(deck: Deck): FlutterFigures {
  checkDeck(deck);
  const beat = TWIST_HZ * Math.sqrt(deck.stiffness);
  const reduced = deck.wind_m_s / (beat * WIDTH_M);
  const fed = AIR_SHARE * measured(reduced);
  const net = deck.damping - fed;
  const rate = -net * TURN * beat;
  return {
    reduced,
    beat_hz: beat,
    fed,
    net,
    double_s: Math.abs(net) < STEADY ? null : Math.LN2 / Math.abs(rate),
    reach_s: net <= -STEADY ? Math.log(MOST_RAD / START_RAD) / rate : null,
    critical_m_s: critical(deck.damping) * beat * WIDTH_M,
    beyond: reduced > CURVE[CURVE.length - 1][0],
    shed_hz: (STROUHAL * deck.wind_m_s) / DEPTH_M,
    in_time_m_s: (beat * DEPTH_M) / STROUHAL,
  };
}

export function advance(deck: Deck, twist: Twist, seconds: number): Twist {
  if (!(Number.isFinite(seconds) && seconds >= 0)) throw new Error("time runs forwards");
  const shown = figures(deck);
  const omega = TURN * shown.beat_hz;
  const size = twist.size * Math.exp(Math.min(50, -shown.net * omega * seconds));
  const phase = (twist.phase + omega * Math.sqrt(1 - shown.net ** 2) * seconds) % TURN;
  return { size: Math.min(MOST_RAD, Math.max(LEAST_RAD, size)), phase };
}

export function swirls(deck: Deck, twist: Twist): Swirl[] {
  const speed = DRIFT * figures(deck).reduced;
  if (speed === 0) return [];
  const found: Swirl[] = [];
  for (const above of [true, false]) {
    const born = (above ? 1.5 : 0.5) * Math.PI;
    // The engine's %, which is never below naught.
    const since = (((twist.phase - born) % TURN) + TURN) % TURN;
    for (let older = 0; older < SWIRLS; older += 1) {
      const along = speed * (since / TURN + older);
      if (along <= 1) found.push({ above, along });
    }
  }
  return found;
}
