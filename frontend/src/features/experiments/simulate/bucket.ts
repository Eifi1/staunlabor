/**
 * The bucket radio, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/bucket_radio.py` — Bessel's integral
 * for J₁, a piston's radiation resistance in a wall and its series, the short
 * circuit of an open vessel's back, a face's power and its level at 1 m, where
 * open and closed are equally loud, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the tone and the vessel's size, and the level,
 * the chart over 160 tones and the trick's dots follow at once. Closed forms,
 * no time loop. Not ported: the page's start, which the page takes from the
 * defaults. A change to the model is made in Python first.
 */

export const C_M_S = 343.0;
export const RHO_KG_M3 = 1.2041;
export const P0_W = 1e-12;
export const SPHERE_M2 = 4 * Math.PI;
export const PIN_D_M = 0.003;
export const EDGE = 8 / (3 * Math.PI);
export const SERIES_KA = 1.0;
export const SERIES_TERMS = 20;
export const EXTRA_POINTS = 40;
export const SERIES_KD = 0.1;
export const START_HZ = 440.0;
export const LOWEST_HZ = 20.0;
export const HIGHEST_HZ = 20_000.0;

export type VesselName = "cup" | "jar" | "bucket";
/** The vessels on the page: name, across the bottom and deep, m. */
export const VESSELS: readonly (readonly [VesselName, number, number])[] = [
  ["cup", 0.06, 0.09],
  ["jar", 0.08, 0.12],
  ["bucket", 0.24, 0.25],
];

/** The engine's `Radio`: the vessel's bottom across and its depth, its lid, the pin's speed and tip. */
export interface Radio {
  bottom_d_m: number;
  depth_m: number;
  lid: boolean;
  speed_m_s: number;
  pin_d_m: number;
}

/** The engine's `BucketFigures`. */
export interface BucketFigures {
  hz: number;
  k: number;
  ka_pin: number;
  ka_bottom: number;
  kd: number;
  pin_resistance: number;
  wall_resistance: number;
  vessel_resistance: number;
  pin_power_w: number;
  vessel_power_w: number;
  pin_db: number;
  vessel_db: number;
  gain_db: number;
  closed_db: number;
  open_db: number;
  low_gain_db: number;
  area_ratio: number;
  corner_hz: number;
  swing_m: number;
}

const finite = (x: number) => Number.isFinite(x);

/** The engine's `Radio.__post_init__`: the same bounds, the same refusals. */
export function checkRadio(r: Radio): void {
  if (!(finite(r.pin_d_m) && r.pin_d_m >= 0.001 && r.pin_d_m <= 0.01)) {
    throw new Error("the pin's tip is 1 to 10 mm across");
  }
  if (!(finite(r.bottom_d_m) && r.bottom_d_m >= r.pin_d_m && r.bottom_d_m <= 0.6)) {
    throw new Error("the bottom is from the pin's tip to 60 cm across");
  }
  if (!(finite(r.depth_m) && r.depth_m >= 0 && r.depth_m <= 0.6)) {
    throw new Error("the vessel is naught to 60 cm deep");
  }
  if (typeof r.lid !== "boolean") throw new Error("the lid is on or off");
  if (!(finite(r.speed_m_s) && r.speed_m_s >= 1e-5 && r.speed_m_s <= 0.1)) {
    throw new Error("the pin moves at 0.01 mm/s to 10 cm/s");
  }
}

function checkHz(hz: number): void {
  if (!(finite(hz) && hz >= LOWEST_HZ && hz <= HIGHEST_HZ)) {
    throw new Error(`a tone is ${LOWEST_HZ} Hz to ${HIGHEST_HZ} Hz`);
  }
}

/** The page's `name`, open, at the pin's start speed. */
export function vessel(name: VesselName): Radio {
  const found = VESSELS.find(([known]) => known === name);
  if (!found) throw new Error(`no vessel ${String(name)}`);
  return { bottom_d_m: found[1], depth_m: found[2], lid: false, speed_m_s: 0.002, pin_d_m: PIN_D_M };
}

/** `J₁(x) = (1/π)·∫₀^π cos(τ − x·sin τ) dτ`, the midpoint rule in `⌊|x|⌋ + 40` points. */
export function besselJ1(x: number): number {
  if (!(finite(x) && Math.abs(x) <= 1e4)) throw new Error("J₁ is taken for |x| up to 10⁴");
  const n = Math.floor(Math.abs(x)) + EXTRA_POINTS;
  let total = 0;
  for (let j = 0; j < n; j++) {
    const tau = (Math.PI * (j + 0.5)) / n;
    total += Math.cos(tau - x * Math.sin(tau));
  }
  return total / n;
}

/** `r = 1 − J₁(2ka)/(ka)`: a circular piston's resistance in a wall; below `ka = 1` its series. */
export function wallResistance(ka: number): number {
  if (!(finite(ka) && ka > 0)) throw new Error("ka is more than naught");
  if (ka >= SERIES_KA) return 1 - besselJ1(2 * ka) / ka;
  let total = 0;
  let term = 1;
  for (let m = 1; m <= SERIES_TERMS; m++) {
    term *= m > 1 ? (-ka * ka) / (m * (m + 1)) : (ka * ka) / 2;
    total += term;
  }
  return total;
}

/** `1 − sin(kd)/(kd)`: two opposite monopoles `d` apart over two alone; its series below `kd = 0.1`. */
export function shortCircuit(kd: number): number {
  if (!(finite(kd) && kd >= 0)) throw new Error("kd is naught or more");
  if (kd >= SERIES_KD) return 1 - Math.sin(kd) / kd;
  const x2 = kd * kd;
  return (x2 / 6) * (1 - (x2 / 20) * (1 - (x2 / 42) * (1 - x2 / 72)));
}

/** `kd` where `sin(kd)/(kd) = ½`, by halving between 1 and π. */
export function halfX(): number {
  let lo = 1.0;
  let hi = Math.PI;
  for (;;) {
    const mid = (lo + hi) / 2;
    if (mid === lo || mid === hi) return lo;
    if (shortCircuit(mid) < 0.5) lo = mid;
    else hi = mid;
  }
}

/** `k = 2π·f/c`. */
export function wavenumber(hz: number): number {
  checkHz(hz);
  return (2 * Math.PI * hz) / C_M_S;
}

/** `d = h + 8a/(3π)`. */
export function pathM(radio: Radio): number {
  return radio.depth_m + (EDGE * radio.bottom_d_m) / 2;
}

/** The pin's tip in the open: half a piston's in a wall. */
export function pinResistance(radio: Radio, hz: number): number {
  return wallResistance((wavenumber(hz) * radio.pin_d_m) / 2) / 2;
}

/** The vessel's bottom: with its lid, half a piston's; open, a piston's times the short circuit. */
export function vesselResistance(radio: Radio, hz: number): number {
  const k = wavenumber(hz);
  const wall = wallResistance((k * radio.bottom_d_m) / 2);
  return radio.lid ? wall / 2 : wall * shortCircuit(k * pathM(radio));
}

/** `Π = ½·ρ·c·S·U²·r`. */
export function powerW(acrossM: number, speedMS: number, resistance: number): number {
  if (!(finite(acrossM) && acrossM > 0 && finite(speedMS) && speedMS >= 0)) {
    throw new Error("a face is wider than naught and moves at naught or more");
  }
  if (!(finite(resistance) && resistance >= 0)) throw new Error("a resistance is naught or more");
  const area = (Math.PI * acrossM * acrossM) / 4;
  return 0.5 * RHO_KG_M3 * C_M_S * area * speedMS * speedMS * resistance;
}

/** `L = 10·log₁₀(Π/P₀) − 10·log₁₀(4π)`; minus infinity for no sound. */
export function levelDb(power: number): number {
  if (!(finite(power) && power >= 0)) throw new Error("a power is naught or more");
  if (power === 0) return Number.NEGATIVE_INFINITY;
  return 10 * Math.log10(power / P0_W) - 10 * Math.log10(SPHERE_M2);
}

/** Where the open vessel is as loud as with its lid. */
export function cornerHz(radio: Radio): number {
  return (halfX() * C_M_S) / (2 * Math.PI * pathM(radio));
}

const dbOf = (r: Radio, hz: number) => levelDb(powerW(r.bottom_d_m, r.speed_m_s, vesselResistance(r, hz)));

/** The page's numbers for `radio` at the tone `hz`. */
export function figures(radio: Radio, hz: number): BucketFigures {
  checkRadio(radio);
  const k = wavenumber(hz);
  const pinR = pinResistance(radio, hz);
  const vesselR = vesselResistance(radio, hz);
  const pinP = powerW(radio.pin_d_m, radio.speed_m_s, pinR);
  const vesselP = powerW(radio.bottom_d_m, radio.speed_m_s, vesselR);
  const pinDb = levelDb(pinP);
  const vesselDb = levelDb(vesselP);
  return {
    hz,
    k,
    ka_pin: (k * radio.pin_d_m) / 2,
    ka_bottom: (k * radio.bottom_d_m) / 2,
    kd: k * pathM(radio),
    pin_resistance: pinR,
    wall_resistance: wallResistance((k * radio.bottom_d_m) / 2),
    vessel_resistance: vesselR,
    pin_power_w: pinP,
    vessel_power_w: vesselP,
    pin_db: pinDb,
    vessel_db: vesselDb,
    gain_db: vesselDb - pinDb,
    closed_db: dbOf({ ...radio, lid: true }, hz),
    open_db: dbOf({ ...radio, lid: false }, hz),
    low_gain_db: 40 * Math.log10(radio.bottom_d_m / radio.pin_d_m),
    area_ratio: (radio.bottom_d_m / radio.pin_d_m) ** 2,
    corner_hz: cornerHz(radio),
    swing_m: radio.speed_m_s / (2 * Math.PI * hz),
  };
}
