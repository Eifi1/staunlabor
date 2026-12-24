/**
 * The white ring in the tube, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/graham_ring.py` (its docstring has the model and its
 * sources): the first ring, where both gases have come to the threshold, the last one, where as much
 * arrives from either side, the way between, and the page's figures; held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sources and the tube's length, and the drawing and the chart follow
 * at once. Not ported: the diffusivities' errors, which only the text states, and the engine's own
 * default tube, which the page takes from the defaults. A change to the model is made in Python first.
 */

export const NH3_TORR_CM2_S = 176;
export const HCL_TORR_CM2_S = 118;
export const ATMOSPHERE_TORR = 760;
export const TEMPERATURE_K = 296;
export const TORR_HPA = 1013.25 / 760;
export const NH3_G_MOL = 17.03;
export const HCL_G_MOL = 36.46;
export const GAS = 8.314462618;
export const SEEN_TORR = 0.04;

export const WEAKEST_HPA = 0.3;
export const STRONGEST_HPA = 700;
export const SHORTEST_CM = 20;
export const LONGEST_CM = 200;
export const START_NH3_HPA = 490;
export const START_HCL_HPA = 220;

export const CELLS = 100;
export const STEP = 0.4;
export const END = 0.6;
export const EARLY = 20;
export const LATE = 80;
export const HALVINGS = 60;
export const FAREST = 6;

/** p_NH3/p_HCl, and the first fog's place as a part of the tube from the hydrogen chloride's end. */
export const MEASURED: readonly (readonly [number, number])[] = [
  [4.3445, 0.41625],
  [0.628, 0.46667],
  [0.347, 0.47],
  [0.1683, 0.48542],
  [0.0805, 0.5154],
  [0.036, 0.53542],
  [0.0174, 0.5725],
  [0.008, 0.62167],
  [0.0035, 0.67917],
  [0.0017, 0.7075],
  [50.5319, 0.35417],
  [10.5102, 0.37792],
  [5.8061, 0.40417],
  [2.8163, 0.4262],
  [1.3469, 0.45875],
  [0.4191, 0.49917],
  [0.2021, 0.52583],
];

/** The engine's `Tube`: both sources' pressures and the tube's length. */
export interface Tube {
  nh3_hpa: number;
  hcl_hpa: number;
  length_cm: number;
}

/** The engine's `Drift`: the pictures' times, the ring's place in each (a part of the tube from the
 *  ammonia's end; the first ring at `EARLY`) and `p_HCl − p_NH3` along the tube. */
export interface Drift {
  seconds: number[];
  shares: number[];
  profiles: number[][];
}

/** The engine's `RingFigures`. */
export interface RingFigures {
  first_share: number;
  first_s: number;
  last_share: number;
  ways: number;
  nh3_m_s: number;
  hcl_m_s: number;
  speed_ratio: number;
  diffusivity_ratio: number;
  flown_km: number;
}

/** The engine's `Tube.__post_init__`: the same bounds, the same refusals. */
function checkTube(tube: Tube): void {
  for (const pressure of [tube.nh3_hpa, tube.hcl_hpa]) {
    if (!(pressure >= WEAKEST_HPA && pressure <= STRONGEST_HPA)) {
      throw new Error(`a source has ${WEAKEST_HPA} to ${STRONGEST_HPA} hPa`);
    }
  }
  if (!(tube.length_cm >= SHORTEST_CM && tube.length_cm <= LONGEST_CM)) {
    throw new Error(`the tube is ${SHORTEST_CM} to ${LONGEST_CM} cm long`);
  }
}

function erfc(z: number): number {
  if (z > FAREST) return 0;
  let term = z;
  let total = z;
  let n = 0;
  while (term > 1e-17 * total) {
    n += 1;
    term *= (2 * z * z) / (2 * n + 1);
    total += term;
  }
  return 1 - (2 / Math.sqrt(Math.PI)) * Math.exp(-z * z) * total;
}

function reach(hpa: number): number {
  const share = (SEEN_TORR * TORR_HPA) / hpa;
  let low = 0;
  let high = FAREST;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    if (erfc(middle) > share) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** Where and when both gases have come to the threshold in the same place. */
export function firstRing(tube: Tube): { share: number; seconds: number } {
  checkTube(tube);
  const nh3 = Math.sqrt(NH3_TORR_CM2_S / ATMOSPHERE_TORR) * reach(tube.nh3_hpa);
  const hcl = Math.sqrt(HCL_TORR_CM2_S / ATMOSPHERE_TORR) * reach(tube.hcl_hpa);
  return { share: nh3 / (nh3 + hcl), seconds: (tube.length_cm / (2 * (nh3 + hcl))) ** 2 };
}

/** Where the ring comes to rest: as much arrives from either side. */
export function lastShare(tube: Tube): number {
  const nh3 = NH3_TORR_CM2_S * tube.nh3_hpa;
  return nh3 / (nh3 + HCL_TORR_CM2_S * tube.hcl_hpa);
}

function meanSpeed(gramsPerMol: number): number {
  return Math.sqrt((8 * GAS * TEMPERATURE_K) / ((Math.PI * gramsPerMol) / 1000));
}

/** `D·w`, in the ammonia's diffusivity: the hydrogen chloride's side is the slower. */
const flowOf = (w: number[]) => w.map((v) => (v < 0 ? v : (HCL_TORR_CM2_S / NH3_TORR_CM2_S) * v));

function naught(flow: number[]): number {
  for (let i = 0; i < CELLS; i += 1) {
    if (flow[i + 1] > 0) return (i + flow[i] / (flow[i] - flow[i + 1])) / CELLS;
  }
  return 1;
}

function spread(tube: Tube, seconds: number): number[] {
  const w = new Array<number>(CELLS + 1).fill(0);
  if (seconds > 0) {
    const nh3 = 2 * Math.sqrt((NH3_TORR_CM2_S / ATMOSPHERE_TORR) * seconds);
    const hcl = 2 * Math.sqrt((HCL_TORR_CM2_S / ATMOSPHERE_TORR) * seconds);
    for (let i = 1; i < CELLS; i += 1) {
      const x = (tube.length_cm * i) / CELLS;
      w[i] = tube.hcl_hpa * erfc((tube.length_cm - x) / hcl) - tube.nh3_hpa * erfc(x / nh3);
    }
  }
  w[0] = -tube.nh3_hpa;
  w[CELLS] = tube.hcl_hpa;
  return w;
}

/** The gases' pressures and the ring's place from the start until it has all but come to rest. */
export function drift(tube: Tube): Drift {
  const unit = tube.length_cm ** 2 / (NH3_TORR_CM2_S / ATMOSPHERE_TORR);
  const step = STEP / CELLS ** 2;
  const first = firstRing(tube);
  const met = first.seconds;
  const seconds = Array.from({ length: EARLY + 1 }, (_, k) => (met * k) / EARLY);
  const profiles = seconds.map((t) => spread(tube, t));
  let w = profiles[EARLY];
  let done = 0;
  for (let k = 1; k <= LATE; k += 1) {
    const stop = Math.round(((met / unit) * ((END * unit) / met) ** (k / LATE) - met / unit) / step);
    for (; done < stop; done += 1) {
      const flow = flowOf(w);
      const next = w.slice();
      for (let i = 1; i < CELLS; i += 1) next[i] += STEP * (flow[i - 1] - 2 * flow[i] + flow[i + 1]);
      w = next;
    }
    seconds.push(met + stop * step * unit);
    profiles.push(w);
  }
  const shares = profiles.map((p) => naught(flowOf(p)));
  shares[EARLY] = first.share;
  return { seconds, shares, profiles };
}

/** The ring's place and the pressures at `seconds`, between two pictures by a straight line: the page's
 *  film only, the engine has no such function. */
export function pictureAt(course: Drift, seconds: number): { share: number; profile: number[] } {
  const { seconds: times, shares, profiles } = course;
  const after = times.findIndex((t) => t >= seconds);
  if (after === 0) return { share: shares[0], profile: profiles[0] };
  if (after < 0) return { share: shares[shares.length - 1], profile: profiles[profiles.length - 1] };
  const part = (seconds - times[after - 1]) / (times[after] - times[after - 1]);
  const between = (a: number, b: number) => a + part * (b - a);
  return {
    share: between(shares[after - 1], shares[after]),
    profile: profiles[after].map((v, i) => between(profiles[after - 1][i], v)),
  };
}

/** The chart's sources for `p_NH3/p_HCl`: the stronger one as at the page's start, the other thinned. */
export function byRatio(ratio: number): Tube {
  return ratio >= START_NH3_HPA / START_HCL_HPA
    ? { nh3_hpa: START_NH3_HPA, hcl_hpa: START_NH3_HPA / ratio, length_cm: 100 }
    : { nh3_hpa: START_HCL_HPA * ratio, hcl_hpa: START_HCL_HPA, length_cm: 100 };
}

export function figures(tube: Tube): RingFigures {
  const first = firstRing(tube);
  const nh3 = meanSpeed(NH3_G_MOL);
  const hcl = meanSpeed(HCL_G_MOL);
  return {
    first_share: first.share,
    first_s: first.seconds,
    last_share: lastShare(tube),
    ways: first.share / (1 - first.share),
    nh3_m_s: nh3,
    hcl_m_s: hcl,
    speed_ratio: nh3 / hcl,
    diffusivity_ratio: NH3_TORR_CM2_S / HCL_TORR_CM2_S,
    flown_km: (nh3 * first.seconds) / 1000,
  };
}
