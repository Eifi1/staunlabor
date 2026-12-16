/**
 * The echo tube, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/echo_tube.py` — the speed of sound
 * and the delay, Kirchhoff's damping by the walls, the open end's reflection
 * (Silva et al.'s fit to Levine and Schwinger), the first cross mode's cut-off
 * by halving `J₁′`'s series and its speed, the calls' spectra, the round trip's
 * spectrum, the inverse transform (radix 2) and the traces it gives, the
 * spectrum chart's levels, the cross mode's parts the drawing follows and the
 * figures — held to it by `simulate.test.ts`. Not ported: the engine's `echo`,
 * the round trip at one frequency, which the trace here sums inside.
 *
 * Why here: the reader moves the tube's length and width and the air's
 * temperature, and picks a call; the charts follow at once. Closed forms and
 * one transform of 16384 points, no time loop. A change to the model is made
 * in Python first.
 */

export const SOUND_0C_M_S = 331.3;
export const KELVIN = 273.15;
export const VISCOSITY_M2_S = 1.5e-5;
export const GAMMA = 1.4;
export const PRANDTL = 0.72;
export const END_ALPHA = 1.2266;
export const END_NU = 0.504;
export const CROSS_FROM = 1.5;
export const CROSS_TO = 2.2;
export const SERIES_TINY = 1e-17;
export const SHORTEST_M = 10.0;
export const LONGEST_M = 100.0;
export const NARROWEST_M = 0.05;
export const WIDEST_M = 0.6;
export const COLDEST_C = -10.0;
export const WARMEST_C = 40.0;
export const LOWEST_HZ = 20.0;
export const HIGHEST_HZ = 4000.0;
export const SAMPLE_HZ = 8192.0;
export const SAMPLES = 16384;
export const CALL_AT_S = 0.15;
export const BLOCK = 32;
export const FADE_FROM_S = 1.35;
export const LATEST_S = 1.65;
export const CLAP_S = 1.2e-4;
export const SHOUT_HZ = 200.0;
export const FORMANTS_HZ = [850.0, 1610.0];
export const FORMANT_SHARES = [1.0, 0.6];
export const FORMANT_WIDTH_HZ = 200.0;
export const SHOUT_FLOOR = 0.2;
export const SHOUT_S = 0.05;
export const WHISTLE_HZ = 1000.0;
export const WHISTLE_OCTAVE = 0.1;
export const WHISTLE_S = 0.06;
export const SHARES: Record<Place, number> = { rim: 1.0, middle: 0.0 };
export const SPECTRUM_POINTS = 121;
export const DB_PER_NP = 20 / Math.log(10);
export const CALLS: readonly Call[] = ["clap", "shout", "whistle"];
export const SWEEP_LATER = [1.1, 1.25, 1.5, 2.0, 2.5, 3.0, 4.0, 5.0];

export type Call = "clap" | "shout" | "whistle";
export type Place = "rim" | "middle";
/** A complex number, `[re, im]`, as the engine's cases write Python's. */
export type Complex = [number, number];

/** The engine's `Tube`: its length, its inside diameter, the air's temperature. */
export interface Tube {
  length_m: number;
  diameter_m: number;
  air_c: number;
}

/** The engine's `Trace`. */
export interface Trace {
  times_s: number[];
  call: number[];
  echo: number[];
}

/** The engine's `Level`. */
export interface Level {
  hz: number;
  call: number;
  plane: number;
  cross: number;
}

/** The engine's `Part`. */
export interface Part {
  hz: number;
  speed_m_s: number;
  arrival_s: number;
  level: number;
}

/** The engine's `EchoFigures`. */
export interface EchoFigures {
  sound_m_s: number;
  delay_s: number;
  cutoff_hz: number;
  ka: number;
  wall_np_m: number;
  wall_db: number;
  end_db: number;
  end_correction_m: number;
  plane_db: number;
  group_speed_m_s: number | null;
  cross_arrival_s: number | null;
}

const fmt = (x: number) => String(x);

/** The engine's `Tube.__post_init__`: a tube it models, or an error (the
 *  figures and the trace ask, as the engine's tube refuses to be built). */
function tubeOk(tube: Tube): Tube {
  if (!(tube.length_m >= SHORTEST_M && tube.length_m <= LONGEST_M)) {
    throw new Error(`the tube is ${fmt(SHORTEST_M)} to ${fmt(LONGEST_M)} m long`);
  }
  if (!(tube.diameter_m >= NARROWEST_M && tube.diameter_m <= WIDEST_M)) {
    throw new Error(`the tube is ${fmt(NARROWEST_M * 100)} to ${fmt(WIDEST_M * 100)} cm across`);
  }
  if (!(tube.air_c >= COLDEST_C && tube.air_c <= WARMEST_C)) {
    throw new Error(`the air is ${fmt(COLDEST_C)} to ${fmt(WARMEST_C)} °C`);
  }
  return tube;
}

function hzOk(hz: number): void {
  if (!(Number.isFinite(hz) && hz >= LOWEST_HZ && hz <= HIGHEST_HZ)) {
    throw new Error(`a frequency here is ${fmt(LOWEST_HZ)} to ${fmt(HIGHEST_HZ)} Hz`);
  }
}

function callOk(call: string): asserts call is Call {
  if (!(CALLS as readonly string[]).includes(call)) throw new Error("a call is a clap, a shout or a whistle");
}

function placeOk(place: string): asserts place is Place {
  if (!(place in SHARES)) throw new Error("one calls at the opening's rim or in its middle");
}

const times = (a: Complex, b: Complex): Complex => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const scaled = (a: Complex, s: number): Complex => [a[0] * s, a[1] * s];
/** `cmath.exp(complex(x, y))`. */
const cexp = (x: number, y: number): Complex => {
  const l = Math.exp(x);
  return [l * Math.cos(y), l * Math.sin(y)];
};
const size = (a: Complex) => Math.hypot(a[0], a[1]);

export function soundMS(celsius: number): number {
  if (celsius <= -KELVIN) throw new Error("no air is colder than absolute zero");
  return SOUND_0C_M_S * Math.sqrt(1 + celsius / KELVIN);
}

export function delayS(tube: Tube): number {
  return (2 * tube.length_m) / soundMS(tube.air_c);
}

export function waveNumber(tube: Tube, hz: number): number {
  return (2 * Math.PI * hz) / soundMS(tube.air_c);
}

function alphaNpM(tube: Tube, hz: number): number {
  const a = tube.diameter_m / 2;
  const thermal = 1 + (GAMMA - 1) / Math.sqrt(PRANDTL);
  return (Math.sqrt(Math.PI * hz * VISCOSITY_M2_S) * thermal) / (a * soundMS(tube.air_c));
}

export function wallNpM(tube: Tube, hz: number): number {
  hzOk(hz);
  return alphaNpM(tube, hz);
}

export function reflection(ka: number): Complex {
  if (!(Number.isFinite(ka) && ka >= 0)) throw new Error("ka is naught or more");
  const x = ka / END_ALPHA;
  const s = (1 + x * x) ** (-(END_NU + 1) / 2);
  const turn = -(END_NU + 1) * Math.atan(x);
  return [-s * Math.cos(turn), -s * Math.sin(turn)];
}

export function endReflection(tube: Tube, hz: number): Complex {
  hzOk(hz);
  return reflection((waveNumber(tube, hz) * tube.diameter_m) / 2);
}

export function endCorrectionM(tube: Tube, hz: number): number {
  hzOk(hz);
  const k = waveNumber(tube, hz);
  return ((END_NU + 1) * Math.atan((k * tube.diameter_m) / 2 / END_ALPHA)) / (2 * k);
}

export function besselJ(m: number, x: number): number {
  if (m !== 0 && m !== 1 && m !== 2) throw new Error("the orders here are 0, 1 and 2");
  if (!(Number.isFinite(x) && x >= 0 && x <= 3)) throw new Error("the series is used from 0 to 3");
  const half = x / 2;
  let term = 1.0;
  for (let j = 1; j <= m; j++) term *= half / j;
  let total = term;
  let j = 0;
  while (Math.abs(term) > SERIES_TINY * Math.abs(total)) {
    j += 1;
    term *= (-half * half) / (j * (j + m));
    total += term;
  }
  return total;
}

const slopeJ1 = (x: number) => (besselJ(0, x) - besselJ(2, x)) / 2;

/** `j′₁₁`, the first zero of `J₁′`: the bracket halved until it cannot be halved. */
function halvedZero(): number {
  let lo = CROSS_FROM;
  let hi = CROSS_TO;
  let atLo = slopeJ1(lo);
  for (;;) {
    const mid = 0.5 * (lo + hi);
    if (mid <= lo || mid >= hi) return mid;
    const value = slopeJ1(mid);
    if (value === 0) return mid;
    if (value > 0 === atLo > 0) {
      lo = mid;
      atLo = value;
    } else {
      hi = mid;
    }
  }
}

let zeroKept: number | null = null;

/** `j′₁₁`, as the engine finds it, kept once found. */
export function crossZero(): number {
  zeroKept ??= halvedZero();
  return zeroKept;
}

export function cutoffHz(tube: Tube): number {
  return (crossZero() * soundMS(tube.air_c)) / (Math.PI * tube.diameter_m);
}

function along(tube: Tube, hz: number): number {
  const ratio = cutoffHz(tube) / hz;
  return ratio < 1 ? Math.sqrt(1 - ratio * ratio) : 0.0;
}

export function groupSpeedMS(tube: Tube, hz: number): number {
  hzOk(hz);
  return soundMS(tube.air_c) * along(tube, hz);
}

export function crossArrivalS(tube: Tube, hz: number): number | null {
  const speed = groupSpeedMS(tube, hz);
  return speed > 0 ? (2 * tube.length_m) / speed : null;
}

function plane(tube: Tube, hz: number): Complex {
  const alpha = alphaNpM(tube, hz);
  const trip = 2 * tube.length_m;
  const turn = reflection((waveNumber(tube, hz) * tube.diameter_m) / 2);
  return times(turn, cexp(-alpha * trip, -(waveNumber(tube, hz) + alpha) * trip));
}

export function planeEcho(tube: Tube, hz: number): Complex {
  hzOk(hz);
  return plane(tube, hz);
}

export function fade(arrivalS: number): number {
  if (arrivalS <= FADE_FROM_S) return 1.0;
  if (arrivalS >= LATEST_S) return 0.0;
  return Math.cos((0.5 * Math.PI * (arrivalS - FADE_FROM_S)) / (LATEST_S - FADE_FROM_S)) ** 2;
}

function cross(tube: Tube, hz: number): Complex {
  const q = along(tube, hz);
  if (q === 0) return [0, 0];
  const kZ = waveNumber(tube, hz) * q;
  const alpha = alphaNpM(tube, hz) / q;
  const trip = 2 * tube.length_m;
  const turn = scaled(reflection((kZ * tube.diameter_m) / 2), fade(trip / (soundMS(tube.air_c) * q)));
  return times(turn, cexp(-alpha * trip, -(kZ + alpha) * trip));
}

export function crossEcho(tube: Tube, hz: number): Complex {
  hzOk(hz);
  return cross(tube, hz);
}

function trip(tube: Tube, share: number, hz: number): Complex {
  if (hz === 0) return [-1.0, 0.0];
  const p = plane(tube, hz);
  if (!share) return p;
  const c = cross(tube, hz);
  return [p[0] + share * c[0], p[1] + share * c[1]];
}

/** A tone's lines, `[frequency, level]`; a clap has none. */
export function lines(call: string): [number, number][] {
  callOk(call);
  if (call === "whistle") {
    return [
      [WHISTLE_HZ, 1.0],
      [2 * WHISTLE_HZ, WHISTLE_OCTAVE],
    ];
  }
  if (call === "clap") return [];
  const out: [number, number][] = [];
  for (let n = 1; n <= Math.trunc(HIGHEST_HZ / SHOUT_HZ); n++) {
    const f = n * SHOUT_HZ;
    let bumps = 0;
    FORMANTS_HZ.forEach((mid, i) => {
      bumps += FORMANT_SHARES[i] * Math.exp(-(((f - mid) / FORMANT_WIDTH_HZ) ** 2));
    });
    out.push([f, SHOUT_FLOOR / n + bumps]);
  }
  return out;
}

export function callSpectrum(call: string, hz: number): Complex {
  callOk(call);
  if (!(Number.isFinite(hz) && hz >= 0)) throw new Error("a frequency is naught or more");
  let s: number;
  if (call === "clap") {
    s = Math.exp(-((2 * Math.PI * hz * CLAP_S) ** 2) / 2);
  } else {
    const sigma = call === "shout" ? SHOUT_S : WHISTLE_S;
    s = 0;
    for (const [f, level] of lines(call)) s += level * Math.exp(-((2 * Math.PI * (hz - f) * sigma) ** 2) / 2);
  }
  return scaled(cexp(0, -2 * Math.PI * hz * CALL_AT_S), s);
}

/** `z_n = Σ_k X_k·e^(+2πi·kn/N)`: radix 2, in place after the bit-reversed order, as the engine. */
export function inverseFft(values: Complex[]): Complex[] {
  const n = values.length;
  if (n < 2 || (n & (n - 1)) !== 0) throw new Error("the transform's length is a power of two");
  const out = values.map((v): Complex => [v[0], v[1]]);
  let j = 0;
  for (let i = 1; i < n; i++) {
    let bit = n >> 1;
    while (j & bit) {
      j ^= bit;
      bit >>= 1;
    }
    j |= bit;
    if (i < j) [out[i], out[j]] = [out[j], out[i]];
  }
  for (let width = 2; width <= n; width *= 2) {
    const half = width / 2;
    const twiddles = Array.from({ length: half }, (_, m): Complex => [
      Math.cos((2 * Math.PI * m) / width),
      Math.sin((2 * Math.PI * m) / width),
    ]);
    for (let start = 0; start < n; start += width) {
      for (let m = 0; m < half; m++) {
        const a = out[start + m];
        const b = times(out[start + m + half], twiddles[m]);
        out[start + m] = [a[0] + b[0], a[1] + b[1]];
        out[start + m + half] = [a[0] - b[0], a[1] - b[1]];
      }
    }
  }
  return out;
}

function envelope(spectrum: Complex[]): number[] {
  const step = SAMPLE_HZ / SAMPLES;
  const padded = spectrum.map((x, k) => scaled(x, k ? 2 * step : step));
  while (padded.length < SAMPLES) padded.push([0, 0]);
  const signal = inverseFft(padded);
  const out: number[] = [];
  for (let i = 0; i < SAMPLES; i += BLOCK) {
    let most = 0;
    for (let k = i; k < i + BLOCK; k++) most = Math.max(most, Math.abs(signal[k][0]));
    out.push(most);
  }
  return out;
}

/** The call and its echo against time: the inverse transform of the call's spectrum and of it times the round trip's. */
export function trace(tube: Tube, call: string, place: string): Trace {
  tubeOk(tube);
  callOk(call);
  placeOk(place);
  const step = SAMPLE_HZ / SAMPLES;
  const share = SHARES[place];
  const sent: Complex[] = [];
  const heard: Complex[] = [];
  for (let k = 0; k <= SAMPLES / 2; k++) {
    const x = callSpectrum(call, k * step);
    sent.push(x);
    heard.push(times(x, trip(tube, share, k * step)));
  }
  const callEnv = envelope(sent);
  const echoEnv = envelope(heard);
  const top = Math.max(...callEnv);
  return {
    times_s: callEnv.map((_, i) => (i * BLOCK) / SAMPLE_HZ),
    call: callEnv.map((v) => v / top),
    echo: echoEnv.map((v) => v / top),
  };
}

/** A tone's lines over its strongest, or a clap's spectrum on a log scale from 20 Hz to 4 kHz. */
function levelsOf(call: string): [number, number][] {
  const tones = lines(call);
  if (tones.length) {
    const top = Math.max(...tones.map(([, level]) => level));
    return tones.map(([f, level]) => [f, level / top]);
  }
  const span = Math.log(HIGHEST_HZ / LOWEST_HZ);
  return Array.from({ length: SPECTRUM_POINTS }, (_, i) => {
    const f = Math.min(HIGHEST_HZ, LOWEST_HZ * Math.exp((span * i) / (SPECTRUM_POINTS - 1)));
    return [f, size(callSpectrum(call, f))];
  });
}

export function spectrum(tube: Tube, call: string, place: string): Level[] {
  placeOk(place);
  const share = SHARES[place];
  return levelsOf(call).map(([f, level]) => ({
    hz: f,
    call: level,
    plane: level * size(planeEcho(tube, f)),
    cross: level * share * size(crossEcho(tube, f)),
  }));
}

export function sweep(tube: Tube, call: string, place: string): Part[] {
  placeOk(place);
  const share = SHARES[place];
  const fC = cutoffHz(tube);
  const tones = lines(call);
  let picked: [number, number][];
  if (tones.length) {
    const top = Math.max(...tones.map(([, level]) => level));
    picked = tones.filter(([f]) => f > fC).map(([f, level]) => [f, level / top]);
  } else {
    picked = SWEEP_LATER.map((r) => fC / Math.sqrt(1 - 1 / (r * r)))
      .filter((f) => f <= HIGHEST_HZ)
      .map((f) => [f, size(callSpectrum(call, f))]);
  }
  return picked.map(([f, level]) => {
    const speed = groupSpeedMS(tube, f);
    return {
      hz: f,
      speed_m_s: speed,
      arrival_s: (2 * tube.length_m) / speed,
      level: level * share * size(cross(tube, f)),
    };
  });
}

export function figures(tube: Tube, hz: number): EchoFigures {
  tubeOk(tube);
  const alpha = wallNpM(tube, hz);
  const wallDb = DB_PER_NP * alpha * 2 * tube.length_m;
  const endDb = -20 * Math.log10(size(endReflection(tube, hz)));
  const speed = groupSpeedMS(tube, hz);
  return {
    sound_m_s: soundMS(tube.air_c),
    delay_s: delayS(tube),
    cutoff_hz: cutoffHz(tube),
    ka: (waveNumber(tube, hz) * tube.diameter_m) / 2,
    wall_np_m: alpha,
    wall_db: wallDb,
    end_db: endDb,
    end_correction_m: endCorrectionM(tube, hz),
    plane_db: wallDb + endDb,
    group_speed_m_s: speed > 0 ? speed : null,
    cross_arrival_s: crossArrivalS(tube, hz),
  };
}
