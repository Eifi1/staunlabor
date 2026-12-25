/**
 * The V behind the ship, in the browser: a port of `backend/staunlabor/domain/experiments/kelvin_wake.py`: the waves that
 * keep up with a push on deep water, their sum at a place, how strong the water is on every ray from the ship and the
 * page's figures, held to it by `simulate.test.ts`.
 *
 * Why here: the reader adds the waves up direction by direction, and the picture follows. A change to the model is made
 * in Python first.
 */

const G = 9.81;
const KMH = 3.6;
export const CRAFTS = {
  duck: { size_m: 0.15, usual_kmh: 2.2, slowest_kmh: 1.6, fastest_kmh: 3.0 },
  tanker: { size_m: 23.0, usual_kmh: 27.0, slowest_kmh: 20.0, fastest_kmh: 34.0 },
  speedboat: { size_m: 5.0, usual_kmh: 54.0, slowest_kmh: 10.0, fastest_kmh: 60.0 },
};
const WAVES_BACK = 6.0;
const SIZES_BACK = 36.0;
export const HALF = 0.4;
const DEEPEST = 12.0;
const TURN = 0.8;
const LEAST_STEPS = 200;
export const FIRST_DEG = 1.0;
export const RAYS_DEG = 25.0;
export const RAY_STEP_DEG = 0.5;
const STRETCH = [0.4, 1.0] as const;
const SAMPLES = 24;

export type Craft = keyof typeof CRAFTS;

/** The engine's `Setup`: what crosses the water, how fast, and up to which direction its waves are added up. */
export interface Setup {
  craft: Craft;
  speed_kmh: number;
  upto_deg: number;
}

/** One wave of the sum: along and across the ship's way in turns of g/v² a metre, and how much of it. */
interface Wave {
  along: number;
  across: number;
  share: number;
}

/** The engine's `ShipwakeFigures`. */
export interface ShipwakeFigures {
  edge_deg: number;
  strongest_deg: number;
  behind_m: number;
  edge_wave_m: number;
  middle: number;
  froude: number;
  last_deg: number;
  width_m: number;
  back_m: number;
  deep_m: number;
}

const RAD = Math.PI / 180;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check({ craft, speed_kmh, upto_deg }: Setup): void {
  if (!Object.hasOwn(CRAFTS, craft)) {
    throw new Error(`what crosses the water is one of ${Object.keys(CRAFTS).join(", ")}`);
  }
  const c = CRAFTS[craft];
  if (!(speed_kmh >= c.slowest_kmh && speed_kmh <= c.fastest_kmh)) {
    throw new Error(`the ${craft} goes ${c.slowest_kmh} to ${c.fastest_kmh} km/h`);
  }
  if (!(upto_deg >= FIRST_DEG && upto_deg <= 90)) {
    throw new Error(`the waves are added up to a direction of ${FIRST_DEG} to 90 degrees`);
  }
}

function wavelengthM(speedKmh: number): number {
  const v = speedKmh / KMH;
  return (2 * Math.PI * v * v) / G;
}

/** The turns of the longest wave a metre: what the sum's waves are counted in. */
export const turnsPerM = (s: Setup) => (2 * Math.PI) / wavelengthM(s.speed_kmh);

const froude = (s: Setup) => s.speed_kmh / KMH / Math.sqrt(G * CRAFTS[s.craft].size_m);

/** Where, seen from the ship, a wave that runs at `thetaDeg` to its way lies, degrees. */
export function rayDeg(thetaDeg: number): number {
  if (!(thetaDeg >= 0 && thetaDeg < 90)) {
    throw new Error("a wave runs at 0 to less than 90 degrees to the ship's way");
  }
  const t = Math.tan(thetaDeg * RAD);
  return Math.atan(t / (1 + 2 * t * t)) / RAD;
}

/** The direction whose waves lie furthest out, degrees. */
export const edgeWaveDeg = () => Math.atan(1 / Math.sqrt(2)) / RAD;

const backM = (s: Setup) => Math.min(WAVES_BACK * wavelengthM(s.speed_kmh), SIZES_BACK * CRAFTS[s.craft].size_m);

function steepest(s: Setup): number {
  const slow = 1 / (2 * Math.PI * froude(s) ** 2);
  return Math.sqrt(Math.sqrt(slow * slow + DEEPEST) / slow - 1);
}

/** The sum's waves up to the reader's direction, their shares counted against the whole sum's. */
export function waves(s: Setup): Wave[] {
  check(s);
  const slow = 1 / (2 * Math.PI * froude(s) ** 2);
  const last = steepest(s);
  const reach = turnsPerM(s) * backM(s);
  const steps = Math.max(LEAST_STEPS, Math.ceil(((2 * last * last * HALF + last) * reach) / TURN));
  const stop = s.upto_deg === 90 ? Infinity : Math.tan(s.upto_deg * RAD);
  const out: Wave[] = [];
  let total = 0;
  for (let i = 0; i < steps; i++) {
    const t = ((i + 0.5) * last) / steps;
    const q = 1 + t * t;
    const share = q * Math.exp(slow * slow * (1 - q * q));
    total += share;
    if (t <= stop) out.push({ along: Math.sqrt(q), across: t * Math.sqrt(q), share });
  }
  return out.map((wave) => ({ ...wave, share: wave.share / total }));
}

/** The water at a place, both ways in turns of the longest wave: 1 would be every wave's crest there. */
function sumAt(sum: readonly Wave[], x: number, y: number): number {
  let water = 0;
  for (const { along, across, share } of sum) water += share * Math.sin(along * x) * Math.cos(across * y);
  return water;
}

/** The strength on every ray from straight behind to `RAYS_DEG`, the strongest 1; the whole sum's, wherever the reader stops. */
export function fan(s: Setup): number[] {
  const sum = waves({ ...s, upto_deg: 90 });
  const [first, end] = STRETCH;
  const far = turnsPerM(s) * backM(s);
  const found = Array.from({ length: Math.round(RAYS_DEG / RAY_STEP_DEG) + 1 }, (_, ray) => {
    const a = ray * RAY_STEP_DEG * RAD;
    let total = 0;
    for (let i = 0; i < SAMPLES; i++) {
      const r = far * (first + ((end - first) * (i + 0.5)) / SAMPLES);
      total += sumAt(sum, r * Math.cos(a), r * Math.sin(a)) ** 2;
    }
    return Math.sqrt(total / SAMPLES);
  });
  const most = Math.max(...found);
  return found.map((f) => f / most);
}

/** The ray with the strongest waves: the top of the parabola through the greatest strength and its neighbours. */
function topOf(f: readonly number[]): number {
  const i = f.indexOf(Math.max(...f));
  if (i === 0 || i === f.length - 1) return i * RAY_STEP_DEG;
  const [below, top, above] = f.slice(i - 1, i + 2);
  return RAY_STEP_DEG * (i + (0.5 * (below - above)) / (below - 2 * top + above));
}

/** The engine's `figures`; `strengths` is the setup's `fan`, which the page draws as well. */
export function figures(s: Setup, strengths: readonly number[] = fan(s)): ShipwakeFigures {
  check(s);
  const longest = wavelengthM(s.speed_kmh);
  const edge = rayDeg(edgeWaveDeg());
  return {
    edge_deg: edge,
    strongest_deg: topOf(strengths),
    behind_m: longest,
    edge_wave_m: longest * Math.cos(edgeWaveDeg() * RAD) ** 2,
    middle: strengths[0],
    froude: froude(s),
    last_deg: Math.atan(steepest(s)) / RAD,
    width_m: 2 * backM(s) * Math.tan(edge * RAD),
    back_m: backM(s),
    deep_m: longest / 2,
  };
}
