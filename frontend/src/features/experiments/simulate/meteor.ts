/**
 * A shooting star, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/meteor_entry.py`: one ball, braked and
 * worn away on a straight path into air that thins out exponentially, its light,
 * its end and the bright stretch, held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the trail follows at once. The path
 * is 400 steps of Runge and Kutta, the end and the greatest light an integral by
 * Simpson's rule. A change to the model is made in Python first.
 */

export const AIR_KG_M3 = 1.29;
export const SCALE_M = 7_160.0;
export const DRAG = 1.0;
export const LIGHT_SHARE = 2e-3;
export const WATT_MAGNITUDE = 6.8;
export const MAGNITUDE_STEP = 1.086;
export const FAINTEST = 6.5;
export const FIREBALL = -4.0;
export const BRIGHT = 0.1;
export const GONE = 0.1;
export const DARK_M_S = 3_000.0;
export const MEAN_PATH_M = 0.12;
export const MEAN_PATH_AT_M = 100_000.0;
export const SINGLE_HITS = 10.0;
export const SHOCK = 0.01;
export const TNT_J_KG = 4.184e6;
export const TOP_M = 180_000.0;
export const STEPS = 400;
export const PARTS = 200;

export type Kind = "stone" | "carbon" | "comet";
type Sight = "unseen" | "star" | "fireball";
type Flow = "single" | "between" | "shock";

/** Each kind's density (kg/m³) and ablation coefficient (s²/m²). */
export const KINDS: Record<Kind, readonly [number, number]> = {
  stone: [3700.0, 0.014e-6],
  carbon: [2000.0, 0.042e-6],
  comet: [750.0, 0.1e-6],
};

/** The engine's `Meteoroid`: what it is made of, how big, how fast and how steep. */
export interface Meteoroid {
  kind: Kind;
  diameter_mm: number;
  speed_km_s: number;
  angle_deg: number;
}

/** The engine's `Path`: the way down in equal steps of height. */
export interface Path {
  height_m: number[];
  time_s: number[];
  speed_m_s: number[];
  mass_left: number[];
  light_w: number[];
}

/** The engine's `Stretch`: where the light is at least a tenth of its greatest. */
interface Stretch {
  from_m: number;
  to_m: number;
  start_s: number;
  seconds: number;
}

/** The engine's `MeteorFigures`. */
export interface MeteorFigures {
  mass_kg: number;
  energy_j: number;
  tnt: number;
  alpha: number;
  beta: number;
  unbraked_end_m: number;
  peak_m: number;
  peak_w: number;
  peak_magnitude: number;
  peak_mass_left: number;
  mean_path_m: number;
  knudsen: number;
  sight: Sight;
  flow: Flow;
  end_m: number;
  end_m_s: number;
  burnt: boolean;
  end_mass_left: number;
  stretch: Stretch;
}

/** The engine's `Meteoroid.__post_init__`: the same bounds, the same refusals. */
function checkMeteoroid(b: Meteoroid): void {
  if (!Object.hasOwn(KINDS, b.kind)) throw new Error(`the kind is one of ${Object.keys(KINDS).join(", ")}`);
  if (!(b.diameter_mm >= 0.2 && b.diameter_mm <= 1000)) throw new Error("the body is 0.2 mm to 1 m across");
  if (!(b.speed_km_s >= 11 && b.speed_km_s <= 72)) throw new Error("the body comes in at 11 to 72 km/s");
  if (!(b.angle_deg >= 10 && b.angle_deg <= 90)) throw new Error("the path is 10 to 90 degrees steep");
}

const sine = (b: Meteoroid) => Math.sin((b.angle_deg * Math.PI) / 180);

const massKg = (b: Meteoroid) => (KINDS[b.kind][0] * Math.PI * (b.diameter_mm / 1000) ** 3) / 6;

const beta = (b: Meteoroid) => (KINDS[b.kind][1] * (b.speed_km_s * 1000) ** 2) / 6;

const alpha = (b: Meteoroid) =>
  (1.5 * DRAG * AIR_KG_M3 * SCALE_M) / (((KINDS[b.kind][0] * b.diameter_mm) / 1000) * sine(b));

/** `s = exp(−β·(1 − e^{2w}))`: the diameter left at the speed `V·e^w`. */
const left = (k: number, w: number) => Math.exp(k * Math.expm1(2 * w));

/** `X = ∫ 2β·s dw` from `w` to naught, by Simpson's rule: the air it takes to slow the ball to `V·e^w`. */
function airMet(k: number, w: number): number {
  const step = -w / PARTS;
  let total = left(k, w) + 1;
  for (let i = 1; i < PARTS; i++) total += (i % 2 ? 4 : 2) * left(k, w + i * step);
  return (2 * k * total * step) / 3;
}

/** `h = H·ln(2αβ/X)`: where the air met has added up to `met`. */
const heightM = (b: Meteoroid, met: number) => SCALE_M * Math.log((2 * alpha(b) * beta(b)) / met);

/** `ln(v/V)` where the light ends, and whether the ball is burnt out there. */
function endW(b: Meteoroid): [number, boolean] {
  const dark = Math.log(DARK_M_S / (b.speed_km_s * 1000));
  if (left(beta(b), dark) > GONE) return [dark, false];
  return [0.5 * Math.log1p(Math.log(GONE) / beta(b)), true];
}

/** `ln(v/V)` at the greatest light, found by halving. */
function peakW(b: Meteoroid): number {
  const k = beta(b);
  let [low] = endW(b);
  let high = 0;
  const past = (w: number) => airMet(k, w) * (4 * k * Math.exp(2 * w) + 5) > 2 * k * left(k, w);
  if (!past(low)) return low;
  for (let i = 0; i < 50; i++) {
    const middle = (low + high) / 2;
    if (past(middle)) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** `I = τ·(dM/dt)·v²/2`, watts. */
function lightW(b: Meteoroid, met: number, w: number): number {
  const v0 = b.speed_km_s * 1000;
  const v = v0 * Math.exp(w);
  const s = left(beta(b), w);
  const lost = (3 * massKg(b) * s * s * met * v ** 3 * sine(b)) / (v0 * v0 * SCALE_M);
  return (LIGHT_SHARE * lost * v * v) / 2;
}

const magnitude = (watts: number) => WATT_MAGNITUDE - MAGNITUDE_STEP * Math.log(watts);

const meanPathM = (height: number) => MEAN_PATH_M * Math.exp((height - MEAN_PATH_AT_M) / SCALE_M);

/** The way down, by the classical Runge-Kutta step over the height. */
export function path(b: Meteoroid): Path {
  checkMeteoroid(b);
  const [k, v0, steep] = [beta(b), b.speed_km_s * 1000, sine(b)];
  const whole = 2 * alpha(b) * k;
  const end = heightM(b, airMet(k, endW(b)[0]));
  const step = (TOP_M - end) / STEPS;
  const met = (h: number) => whole * Math.exp(-h / SCALE_M);
  const slope = (h: number, w: number): [number, number] => [
    -met(h) / (2 * k * left(k, w) * SCALE_M),
    Math.exp(-w) / (v0 * steep),
  ];
  let w = -met(TOP_M) / (2 * k);
  let t = 0;
  const out: Path = { height_m: [], time_s: [], speed_m_s: [], mass_left: [], light_w: [] };
  for (let i = 0; i <= STEPS; i++) {
    const h = TOP_M - i * step;
    out.height_m.push(h);
    out.time_s.push(t);
    out.speed_m_s.push(v0 * Math.exp(w));
    out.mass_left.push(left(k, w) ** 3);
    out.light_w.push(lightW(b, met(h), w));
    const [a1, b1] = slope(h, w);
    const [a2, b2] = slope(h - step / 2, w + (step / 2) * a1);
    const [a3, b3] = slope(h - step / 2, w + (step / 2) * a2);
    const [a4, b4] = slope(h - step, w + step * a3);
    w += (step / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
    t += (step / 6) * (b1 + 2 * b2 + 2 * b3 + b4);
  }
  return out;
}

/** Where the light is at least `BRIGHT` of its greatest, between two steps by the straight line. */
function stretch(p: Path, greatest: number): Stretch {
  const enough = BRIGHT * greatest;
  const first = p.light_w.findIndex((light) => light >= enough);
  let last = STEPS;
  while (p.light_w[last] < enough) last--;
  const crossing = (k: number): [number, number] => {
    const part = (enough - p.light_w[k]) / (p.light_w[k + 1] - p.light_w[k]);
    return [
      p.height_m[k] + part * (p.height_m[k + 1] - p.height_m[k]),
      p.time_s[k] + part * (p.time_s[k + 1] - p.time_s[k]),
    ];
  };
  const [top, start] = crossing(first - 1);
  const [bottom, stop] = last < STEPS ? crossing(last) : [p.height_m[STEPS], p.time_s[STEPS]];
  return { from_m: top, to_m: bottom, start_s: start, seconds: stop - start };
}

function sight(atPeak: number): Sight {
  if (atPeak > FAINTEST) return "unseen";
  return atPeak >= FIREBALL ? "star" : "fireball";
}

function flow(knudsen: number): Flow {
  if (knudsen > SINGLE_HITS) return "single";
  return knudsen < SHOCK ? "shock" : "between";
}

/** `V²/2` over TNT's energy: how many times its own mass in TNT a body carries. */
export const tnt = (speedKmS: number) => (speedKmS * 1000) ** 2 / 2 / TNT_J_KG;

/** The page's numbers for `b`. */
export function figures(b: Meteoroid): MeteorFigures {
  checkMeteoroid(b);
  const [k, m, v0] = [beta(b), massKg(b), b.speed_km_s * 1000];
  const top = peakW(b);
  const [low, burnt] = endW(b);
  const met = airMet(k, top);
  const [peak, light, share] = [heightM(b, met), lightW(b, met, top), left(k, top)];
  const free = meanPathM(peak);
  const knudsen = free / ((share * b.diameter_mm) / 2000);
  return {
    mass_kg: m,
    energy_j: (m * v0 * v0) / 2,
    tnt: tnt(b.speed_km_s),
    alpha: alpha(b),
    beta: k,
    unbraked_end_m: heightM(b, 1),
    peak_m: peak,
    peak_w: light,
    peak_magnitude: magnitude(light),
    peak_mass_left: share ** 3,
    mean_path_m: free,
    knudsen,
    sight: sight(magnitude(light)),
    flow: flow(knudsen),
    end_m: heightM(b, airMet(k, low)),
    end_m_s: v0 * Math.exp(low),
    burnt,
    end_mass_left: left(k, low) ** 3,
    stretch: stretch(path(b), light),
  };
}
