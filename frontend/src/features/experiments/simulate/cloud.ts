/**
 * The cloud chamber, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/cloud_chamber.py` — Antoine's curve
 * through the CRC's three points and its latent heat, the chamber's straight
 * temperature and vapour, the saturation, its peak and the sensitive layer; the
 * muon's descent in closed form; the muons and the alphas drawn from Mulberry32
 * and the part of each path inside the layer — held to it by
 * `simulate.test.ts`. Not ported: `half_distance_m`, which only the checks ask.
 *
 * Why here: the reader moves the plate's temperature and the muon's energy and
 * height, and the tracks come and go every frame. Not ported: the exhibit's
 * chamber, its descent and the first run's seed, which the page takes from the
 * defaults. A change to the model is made in Python first.
 */

export const MUON_MEV = 105.6583755;
export const MUON_LIFE_S = 2.1969811e-6;
export const LIGHT_M_S = 299_792_458.0;
export const FLUX_CM2_MIN = 1.0;
export const VAPOUR_POINTS: readonly (readonly [number, number])[] = [
  [-26.1, 1.0],
  [2.4, 10.0],
  [23.8, 40.0],
];
export const MMHG_PA = 101_325.0 / 760.0;
export const GAS_J_MOL_K = 8.314462618;
export const KELVIN = 273.15;
export const COLDEST_C = -60.0;
export const WARMEST_C = 40.0;
export const GEIGER_CM = 0.325;
export const GEIGER_K = 288.15;
export const RADON_Q_MEV = 5.59;
export const RADON_A = 222;
export const MOST_EVENTS = 20_000;
const GOLDEN = (Math.sqrt(5) - 1) / 2;
const PEAK_STEPS = 90;
const MASK = 0xffffffff;

/** The engine's `Chamber`. */
export interface Chamber {
  side_m: number;
  height_m: number;
  top_c: number;
  plate_c: number;
  threshold: number;
  radon_bq_m3: number;
}

/** The engine's `Descent`. */
export interface Descent {
  production_m: number;
  ground_mev: number;
  loss_mev_m: number;
}

/** The engine's `Flight`. */
export interface Flight {
  top_mev: number;
  ground_mev: number;
  gamma_top: number;
  gamma_ground: number;
  lab_s: number;
  proper_s: number;
  dilation: number;
  survival: number;
  survival_without: number;
}

export type Kind = "muon" | "alpha";

/** The engine's `Event`. */
export interface Event {
  kind: Kind;
  t_s: number;
  x_m: number;
  y_m: number;
  z_m: number;
  dx: number;
  dy: number;
  dz: number;
  length_m: number;
}

/** The engine's `Track`: the part of a path inside the layer. */
export interface Track {
  kind: Kind;
  t_s: number;
  x0_m: number;
  y0_m: number;
  z0_m: number;
  x1_m: number;
  y1_m: number;
  z1_m: number;
}

/** The engine's `CloudFigures`. */
export interface CloudFigures {
  per_minute: number;
  spread: number;
  alphas_per_minute: number;
  peak_saturation: number;
  peak_m: number;
  layer_low_m: number;
  layer_high_m: number;
  alpha_mev: number;
  alpha_range_m: number;
  flight: Flight;
  decay_length_m: number;
  per_minute_without: number;
  years_between_without: number;
}

function antoine(points: readonly (readonly [number, number])[]): [number, number, number] {
  const [[t1, p1], [t2, p2], [t3, p3]] = points;
  const [y1, y2, y3] = [Math.log10(p1), Math.log10(p2), Math.log10(p3)];
  const q = (((y3 - y2) / (y2 - y1)) * (t2 - t1)) / (t3 - t2);
  const c = (q * t3 - t1) / (1 - q);
  const b = ((y2 - y1) * (t1 + c) * (t2 + c)) / (t2 - t1);
  return [y1 + b / (t1 + c), b, c];
}

export const ANTOINE = antoine(VAPOUR_POINTS);

function temperatureOk(tC: number): void {
  if (!(Number.isFinite(tC) && tC >= COLDEST_C && tC <= WARMEST_C)) {
    throw new Error(`the vapour's curve is used from ${COLDEST_C} to ${WARMEST_C} °C`);
  }
}

export function vapourPa(tC: number): number {
  temperatureOk(tC);
  const [a, b, c] = ANTOINE;
  return 10 ** (a - b / (c + tC)) * MMHG_PA;
}

export function latentHeatJMol(tC: number): number {
  temperatureOk(tC);
  const [, b, c] = ANTOINE;
  const kelvin = tC + KELVIN;
  return (GAS_J_MOL_K * kelvin * kelvin * Math.log(10) * b) / (c + tC) ** 2;
}

/** The engine's `Chamber`'s own refusals, for a chamber the page builds. */
export function chamberOk(chamber: Chamber): Chamber {
  if (!(chamber.side_m >= 0.05 && chamber.side_m <= 1)) throw new Error("the plate is 5 cm to 1 m across");
  if (!(chamber.height_m >= 0.02 && chamber.height_m <= 0.5)) throw new Error("the chamber is 2 to 50 cm high");
  temperatureOk(chamber.top_c);
  temperatureOk(chamber.plate_c);
  if (!(chamber.plate_c <= chamber.top_c - 5)) throw new Error("the plate is at least 5 °C colder than the lid");
  if (!(chamber.threshold > 1 && chamber.threshold <= 10)) {
    throw new Error("a track needs a saturation above 1, at most 10");
  }
  if (!(chamber.radon_bq_m3 >= 0 && chamber.radon_bq_m3 <= 10_000)) {
    throw new Error("the air holds 0 to 10,000 Bq of radon a cubic metre");
  }
  return chamber;
}

function heightOk(chamber: Chamber, zM: number): void {
  if (!(Number.isFinite(zM) && zM >= 0 && zM <= chamber.height_m)) {
    throw new Error("a height lies between the plate and the lid");
  }
}

export function temperatureC(chamber: Chamber, zM: number): number {
  heightOk(chamber, zM);
  return chamber.plate_c + ((chamber.top_c - chamber.plate_c) * zM) / chamber.height_m;
}

export function pressurePa(chamber: Chamber, zM: number): number {
  heightOk(chamber, zM);
  const low = vapourPa(chamber.plate_c);
  const high = vapourPa(chamber.top_c);
  return low + ((high - low) * zM) / chamber.height_m;
}

export function saturation(chamber: Chamber, zM: number): number {
  return pressurePa(chamber, zM) / vapourPa(temperatureC(chamber, zM));
}

/** Where the vapour is most supersaturated, and how much: `[z, S]`, by the golden section. */
export function peak(chamber: Chamber): [number, number] {
  let lo = 0.0;
  let hi = chamber.height_m;
  let a = hi - GOLDEN * (hi - lo);
  let b = lo + GOLDEN * (hi - lo);
  let sa = saturation(chamber, a);
  let sb = saturation(chamber, b);
  for (let i = 0; i < PEAK_STEPS; i++) {
    if (sa < sb) {
      [lo, a, sa] = [a, b, sb];
      b = lo + GOLDEN * (hi - lo);
      sb = saturation(chamber, b);
    } else {
      [hi, b, sb] = [b, a, sa];
      a = hi - GOLDEN * (hi - lo);
      sa = saturation(chamber, a);
    }
  }
  const z = 0.5 * (lo + hi);
  return [z, saturation(chamber, z)];
}

function crossing(chamber: Chamber, below: number, above: number): number {
  for (;;) {
    const mid = 0.5 * (below + above);
    if (mid === below || mid === above) return mid;
    if (saturation(chamber, mid) < chamber.threshold) below = mid;
    else above = mid;
  }
}

/** The sensitive layer, `[z_low, z_high]`; `null` where the vapour never reaches the threshold. */
export function layer(chamber: Chamber): [number, number] | null {
  const [z, most] = peak(chamber);
  if (most < chamber.threshold) return null;
  return [crossing(chamber, 0.0, z), crossing(chamber, chamber.height_m, z)];
}

// ── the muon's descent ───────────────────────────────────────────────────────

function energyOk(eMeV: number): void {
  if (!(Number.isFinite(eMeV) && eMeV > MUON_MEV && eMeV <= 1e6)) {
    throw new Error("a muon's energy is above its mass, 105.66 MeV, and at most 1 TeV");
  }
}

export function betaGamma(eMeV: number): number {
  energyOk(eMeV);
  const gamma = eMeV / MUON_MEV;
  return Math.sqrt(gamma * gamma - 1);
}

export function decayLengthM(eMeV: number): number {
  return betaGamma(eMeV) * LIGHT_M_S * MUON_LIFE_S;
}

/** The engine's `Descent`'s own refusals. */
export function descentOk(descent: Descent): Descent {
  if (!(descent.production_m >= 100 && descent.production_m <= 30_000)) {
    throw new Error("a muon is made 100 m to 30 km up");
  }
  energyOk(descent.ground_mev);
  if (!(descent.loss_mev_m >= 0 && descent.loss_mev_m <= 1)) throw new Error("a muon loses 0 to 1 MeV a metre");
  return descent;
}

export function flight(topMeV: number, groundMeV: number, pathM: number): Flight {
  energyOk(topMeV);
  energyOk(groundMeV);
  if (!(Number.isFinite(pathM) && pathM > 0 && pathM <= 100_000) || groundMeV > topMeV) {
    throw new Error("a muon comes down 0 to 100 km and loses energy on the way");
  }
  const g0 = topMeV / MUON_MEV;
  const g1 = groundMeV / MUON_MEV;
  const p0 = betaGamma(topMeV);
  const p1 = betaGamma(groundMeV);
  let lab: number;
  let proper: number;
  if (g0 - g1 <= 1e-9 * g0) {
    lab = (pathM * g1) / (p1 * LIGHT_M_S);
    proper = pathM / (p1 * LIGHT_M_S);
  } else {
    lab = (pathM * (p0 - p1)) / ((g0 - g1) * LIGHT_M_S);
    proper = (pathM * (Math.acosh(g0) - Math.acosh(g1))) / ((g0 - g1) * LIGHT_M_S);
  }
  return {
    top_mev: topMeV,
    ground_mev: groundMeV,
    gamma_top: g0,
    gamma_ground: g1,
    lab_s: lab,
    proper_s: proper,
    dilation: lab / proper,
    survival: Math.exp(-proper / MUON_LIFE_S),
    survival_without: Math.exp(-lab / MUON_LIFE_S),
  };
}

export function descend(descent: Descent): Flight {
  const top = descent.ground_mev + descent.loss_mev_m * descent.production_m;
  return flight(top, descent.ground_mev, descent.production_m);
}

// ── the stream of tracks ─────────────────────────────────────────────────────

export function muonRatePerS(chamber: Chamber, descent: Descent, dilated = true): number {
  const rate = (FLUX_CM2_MIN / 60) * (chamber.side_m * 100) ** 2;
  if (dilated) return rate;
  const f = descend(descent);
  return (rate * f.survival_without) / f.survival;
}

export function alphaEnergyMeV(qMeV: number = RADON_Q_MEV, massNumber: number = RADON_A): number {
  if (!(Number.isFinite(qMeV) && qMeV > 0 && qMeV <= 20) || !(massNumber >= 8 && massNumber <= 300)) {
    throw new Error("an alpha decay releases up to 20 MeV from a nucleus of 8 to 300 nucleons");
  }
  return (qMeV * (massNumber - 4)) / massNumber;
}

export function alphaRangeM(eMeV: number, tC: number): number {
  if (!(Number.isFinite(eMeV) && eMeV >= 3 && eMeV <= 9))
    throw new Error("Geiger's rule is used for alphas of 3 to 9 MeV");
  temperatureOk(tC);
  return (((GEIGER_CM * eMeV ** 1.5) / 100) * (tC + KELVIN)) / GEIGER_K;
}

export function alphaRatePerS(chamber: Chamber): number {
  return chamber.radon_bq_m3 * chamber.side_m * chamber.side_m * chamber.height_m;
}

/** Mulberry32 from `seed`: a draw in `[0, 1)` at every call, the engine's bit for bit. */
function draws(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function runOk(seed: number, count: number): void {
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= MASK))
    throw new Error("a seed is a whole number from 0 to 2³² − 1");
  if (!(Number.isInteger(count) && count >= 0 && count <= MOST_EVENTS)) {
    throw new Error(`a run draws 0 to ${MOST_EVENTS} events`);
  }
}

export function muons(chamber: Chamber, descent: Descent, seed: number, count: number, dilated = true): Event[] {
  runOk(seed, count);
  const rate = muonRatePerS(chamber, descent, dilated);
  const next = draws(seed);
  const out: Event[] = [];
  let t = 0.0;
  for (let i = 0; i < count; i++) {
    const [wait, x, y, u, turn] = [next(), next(), next(), next(), next()];
    t += -Math.log(1 - wait) / rate;
    const cosT = (1 - u) ** 0.25;
    const sinT = Math.sqrt(1 - cosT * cosT);
    const phi = 2 * Math.PI * turn;
    out.push({
      kind: "muon",
      t_s: t,
      x_m: x * chamber.side_m,
      y_m: y * chamber.side_m,
      z_m: 0.0,
      dx: sinT * Math.cos(phi),
      dy: sinT * Math.sin(phi),
      dz: -cosT,
      length_m: chamber.height_m / cosT,
    });
  }
  return out;
}

export function alphas(chamber: Chamber, seed: number, count: number): Event[] {
  runOk(seed, count);
  const rate = alphaRatePerS(chamber);
  if (rate === 0) return [];
  const energy = alphaEnergyMeV();
  const next = draws((seed + 1) % 4294967296);
  const out: Event[] = [];
  let t = 0.0;
  for (let i = 0; i < count; i++) {
    const [wait, x, y, z, u, turn] = [next(), next(), next(), next(), next(), next()];
    t += -Math.log(1 - wait) / rate;
    const cosT = 1 - 2 * u;
    const sinT = Math.sqrt(Math.max(0.0, 1 - cosT * cosT));
    const phi = 2 * Math.PI * turn;
    const height = z * chamber.height_m;
    out.push({
      kind: "alpha",
      t_s: t,
      x_m: x * chamber.side_m,
      y_m: y * chamber.side_m,
      z_m: height,
      dx: sinT * Math.cos(phi),
      dy: sinT * Math.sin(phi),
      dz: cosT,
      length_m: alphaRangeM(energy, temperatureC(chamber, height)),
    });
  }
  return out;
}

/** Liang–Barsky: the share `[s0, s1]` of `start + s·way` inside the box; `null` where none is. */
function clip(start: number[], way: number[], lows: number[], highs: number[]): [number, number] | null {
  let s0 = 0.0;
  let s1 = 1.0;
  for (let i = 0; i < 3; i++) {
    const [p, d, lo, hi] = [start[i], way[i], lows[i], highs[i]];
    if (d === 0) {
      if (!(lo <= p && p <= hi)) return null;
      continue;
    }
    const a = (lo - p) / d;
    const b = (hi - p) / d;
    s0 = Math.max(s0, Math.min(a, b));
    s1 = Math.min(s1, Math.max(a, b));
    if (s0 >= s1) return null;
  }
  return [s0, s1];
}

/** What of `event`'s path the chamber shows, given its layer (`layer(chamber)`, worked out once a frame). */
export function track(chamber: Chamber, event: Event, bounds: [number, number] | null = layer(chamber)): Track | null {
  if (bounds === null) return null;
  const way = [event.dx * event.length_m, event.dy * event.length_m, event.dz * event.length_m];
  let start = [event.x_m, event.y_m, event.z_m];
  // A muon's path runs from the lid down to where it crosses the plate.
  if (event.kind === "muon") start = [event.x_m - way[0], event.y_m - way[1], event.z_m - way[2]];
  const side = chamber.side_m;
  const shares = clip(start, way, [0.0, 0.0, bounds[0]], [side, side, bounds[1]]);
  if (shares === null) return null;
  const [a, b] = shares.map((share) => start.map((s, i) => s + way[i] * share));
  return { kind: event.kind, t_s: event.t_s, x0_m: a[0], y0_m: a[1], z0_m: a[2], x1_m: b[0], y1_m: b[1], z1_m: b[2] };
}

export function figures(chamber: Chamber, descent: Descent): CloudFigures {
  const perMinute = muonRatePerS(chamber, descent) * 60;
  const [z, most] = peak(chamber);
  const bounds = layer(chamber) ?? [0.0, 0.0];
  const middle = bounds[1] > 0 ? 0.5 * (bounds[0] + bounds[1]) : z;
  const energy = alphaEnergyMeV();
  const f = descend(descent);
  const without = (perMinute * f.survival_without) / f.survival;
  return {
    per_minute: perMinute,
    spread: Math.sqrt(perMinute),
    alphas_per_minute: alphaRatePerS(chamber) * 60,
    peak_saturation: most,
    peak_m: z,
    layer_low_m: bounds[0],
    layer_high_m: bounds[1],
    alpha_mev: energy,
    alpha_range_m: alphaRangeM(energy, temperatureC(chamber, middle)),
    flight: f,
    decay_length_m: decayLengthM(descent.ground_mev),
    per_minute_without: without,
    years_between_without: 1 / (without * 60 * 24 * 365.25),
  };
}
