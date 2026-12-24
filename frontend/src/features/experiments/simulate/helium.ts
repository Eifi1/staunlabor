/**
 * The cup that empties itself, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/superfluid_film.py` (the superfluid's
 * share, the level after a while and the page's figures), held to it by
 * `simulate.test.ts`.
 *
 * Why here: the level sinks frame by frame and the figures follow the sliders at
 * once. Closed forms, no time loop. A change to the model is made in Python first.
 */

export const LAMBDA_K = 2.1768;
export const SHARES: readonly (readonly [number, number])[] = [
  [1.0, 0.993],
  [1.05, 0.99],
  [1.1, 0.986],
  [1.15, 0.981],
  [1.2, 0.974],
  [1.25, 0.966],
  [1.3, 0.955],
  [1.35, 0.942],
  [1.4, 0.927],
  [1.45, 0.909],
  [1.5, 0.889],
  [1.55, 0.865],
  [1.6, 0.838],
  [1.65, 0.807],
  [1.7, 0.771],
  [1.75, 0.732],
  [1.8, 0.687],
  [1.85, 0.636],
  [1.9, 0.58],
  [1.95, 0.518],
  [2.0, 0.447],
  [2.05, 0.362],
  [2.1, 0.259],
  [2.11, 0.236],
  [2.12, 0.212],
  [2.13, 0.186],
  [2.14, 0.158],
  [2.15, 0.128],
  [2.16, 0.093],
  [2.17, 0.05],
  [2.171, 0.045],
  [2.172, 0.039],
  [2.173, 0.033],
  [2.174, 0.027],
  [2.175, 0.021],
  [2.176, 0.012],
  [LAMBDA_K, 0],
];
export const ORDINARY_PA_S = 2.635e-6;
export const ORDINARY_KG_M3 = 146.1;
export const G_M_S2 = 9.80665;
export const FILM_CM = 3.0e-6;
export const FLOW_CM2_S = 1.0e-4;
export const RIM_CM = 1.5;
export const TEMPS_K = [1.0, 2.5] as const;
export const INSIDES_MM = [2.0, 30.0] as const;
export const DEPTHS_MM = [20.0, 100.0] as const;
export const FULL_UNDER_MM = 5.0;
export const HOUR_S = 3600.0;

/** The engine's `Cup`: the helium's temperature, the cup's inside across and its depth, the level. */
export interface Cup {
  temp_k: number;
  inside_mm: number;
  depth_mm: number;
  level_mm: number;
}

/** The engine's `HeliumFigures`. */
export interface HeliumFigures {
  share: number;
  film_nm: number;
  speed_cm_s: number;
  rate_cm2_h: number;
  sinks_mm: number;
  left_h: number | null;
  whole_h: number | null;
  sticky_h: number;
}

const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;

/** The engine's `Cup.__post_init__`: the same bounds, the same refusals. */
function checkCup(cup: Cup): void {
  if (!within(cup.temp_k, TEMPS_K)) throw new Error("the helium has 1 to 2.5 K");
  if (!within(cup.inside_mm, INSIDES_MM)) throw new Error("the cup is 2 to 30 mm across inside");
  if (!within(cup.depth_mm, DEPTHS_MM)) throw new Error("the cup is 20 to 100 mm deep");
  if (!within(cup.level_mm, [0, cup.depth_mm - FULL_UNDER_MM])) {
    throw new Error("the helium stands between the bottom and 5 mm under the rim");
  }
}

function superfluidShare(tempK: number): number {
  if (!(Number.isFinite(tempK) && tempK >= SHARES[0][0])) throw new Error("the table is used from 1 K up");
  for (let i = 1; i < SHARES.length; i += 1) {
    const [cold, more] = SHARES[i - 1];
    const [warm, less] = SHARES[i];
    if (tempK <= warm) return more + ((less - more) * (tempK - cold)) / (warm - cold);
  }
  return 0;
}

const overCm = (cup: Cup, levelMm: number) => (cup.depth_mm - levelMm) / 10 + RIM_CM;

const fallOf = (cup: Cup) => (4 * FLOW_CM2_S * superfluidShare(cup.temp_k)) / (cup.inside_mm / 10);

export function levelAfter(cup: Cup, seconds: number): number {
  checkCup(cup);
  if (!(Number.isFinite(seconds) && seconds >= 0)) throw new Error("time goes on by naught or more seconds");
  const fall = fallOf(cup);
  if (fall === 0) return cup.level_mm;
  const over = (overCm(cup, cup.level_mm) ** 1.25 + 1.25 * fall * seconds) ** 0.8;
  return Math.min(cup.level_mm, Math.max(0, cup.depth_mm - 10 * (over - RIM_CM)));
}

function hoursFrom(cup: Cup, levelMm: number): number | null {
  const fall = fallOf(cup);
  if (fall === 0) return null;
  const way = overCm(cup, 0) ** 1.25 - overCm(cup, levelMm) ** 1.25;
  return way / (1.25 * fall) / HOUR_S;
}

function stickyHours(cup: Cup): number {
  const flow = (ORDINARY_KG_M3 * G_M_S2 * (FILM_CM ** 3 * 1e-8)) / (3 * ORDINARY_PA_S);
  const top = overCm(cup, cup.depth_mm - FULL_UNDER_MM) / 100;
  const foot = overCm(cup, 0) / 100;
  return (foot ** 2 - top ** 2) / 2 / ((4 * flow) / (cup.inside_mm / 1000)) / HOUR_S;
}

export function figures(cup: Cup): HeliumFigures {
  checkCup(cup);
  const share = superfluidShare(cup.temp_k);
  const over = overCm(cup, cup.level_mm);
  const film = FILM_CM / over ** (1 / 3);
  const rate = (FLOW_CM2_S * share) / over ** 0.25;
  return {
    share,
    film_nm: film * 1e7,
    speed_cm_s: share > 0 ? rate / (share * film) : 0,
    rate_cm2_h: rate * HOUR_S,
    sinks_mm: cup.level_mm - levelAfter(cup, HOUR_S),
    left_h: hoursFrom(cup, cup.level_mm),
    whole_h: hoursFrom(cup, cup.depth_mm - FULL_UNDER_MM),
    sticky_h: stickyHours(cup),
  };
}
