/**
 * Rubens' flame tube, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rubens.py` — the pipe's tones, the
 * steady sound along it, and the flames that the sound's swing feeds — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the reader turns the loudspeaker's tone and loudness while the
 * flames answer, and the strobe's slow pressure line moves every frame. There
 * is no route. The engine's searches for the resonance peaks and for the
 * spacing of the tall flames are not ported (the page names the tones by the
 * formula); a change to the physics is made in Python first.
 */

export type Gas = "propane" | "methane" | "air";

/** The speed of sound at 20 °C and one atmosphere, m/s (NIST; dry air: Wikipedia). */
export const SOUND_M_S: Record<Gas, number> = { propane: 246.59, methane: 445.01, air: 343.0 };
/** The gases, the exhibit's first, and the ones that burn. */
export const GASES: readonly Gas[] = ["propane", "methane", "air"];
export const BURNING: readonly Gas[] = ["propane", "methane"];
/** Between two holes, m. */
export const HOLE_SPACING_M = 0.025;
/** The tones the loudspeaker plays, Hz, and where the page starts. */
export const LOWEST_HZ = 20.0;
export const HIGHEST_HZ = 2000.0;
export const START_HZ = 450.0;
/** A sound level's reference, Pa (rms). */
export const REFERENCE_PA = 20e-6;

const SEARCH_STEPS = 80;
const AGM_STEPS = 40;
const GOLDEN = (Math.sqrt(5) - 1) / 2;

/** The engine's `Tube`. */
export interface Tube {
  length_m: number;
  gas: Gas;
  damping_per_s: number;
  drive_pa: number;
  gas_pa: number;
}

/** A complex number, `[re, im]`. */
export type Complex = readonly [number, number];

/** `c`: the speed of sound in the pipe's gas. */
export const soundMS = (tube: Tube) => SOUND_M_S[tube.gas];

/** Whether the pipe's gas burns: air does not. */
export const burns = (tube: Tube) => BURNING.includes(tube.gas);

/** `fₙ = n·c/(2L)`. */
export function modeHz(tube: Tube, n: number): number {
  if (n < 1) throw new Error("a tone has at least one half-wave");
  return (n * soundMS(tube)) / (2 * tube.length_m);
}

/** `2Lf/c`: the half-waves of the tone in the pipe. */
export const halfWaves = (tube: Tube, hz: number) => (2 * tube.length_m * hz) / soundMS(tube);

function checkTone(hz: number): void {
  if (!(hz >= LOWEST_HZ && hz <= HIGHEST_HZ)) throw new Error("the loudspeaker plays 20 to 2000 Hz");
}

/** `λ/2 = c/(2f)`. */
export function halfWaveM(tube: Tube, hz: number): number {
  checkTone(hz);
  return soundMS(tube) / (2 * hz);
}

/** `k = (ω/c)·√(1 − iγ/ω) = a − ib`, the root written out as the engine's. */
export function wavenumber(tube: Tube, hz: number): Complex {
  checkTone(hz);
  const omega = 2 * Math.PI * hz;
  const s = tube.damping_per_s / omega;
  const re = Math.sqrt((Math.hypot(1.0, s) + 1) / 2);
  const scale = omega / soundMS(tube);
  return [scale * re, (-scale * s) / (2 * re)];
}

/** `|p̂(x)|`: the sound's swing at `xM` from the loudspeaker, each way. */
export function amplitudePa(tube: Tube, hz: number, xM: number): number {
  const k = wavenumber(tube, hz);
  const a = k[0];
  const b = -k[1];
  const s = tube.length_m - xM;
  const length = tube.length_m;
  const top = Math.sqrt(Math.cos(a * s) ** 2 + Math.sinh(b * s) ** 2);
  const bottom = Math.sqrt(Math.sin(a * length) ** 2 + Math.sinh(b * length) ** 2);
  return (tube.drive_pa * top) / bottom;
}

/** `p̂(x) = −i·P₀·cos(k(L − x))/sin(kL)`, in real parts as the engine's. */
export function pressure(tube: Tube, hz: number, xM: number): Complex {
  const k = wavenumber(tube, hz);
  const a = k[0];
  const b = -k[1];
  const s = tube.length_m - xM;
  const length = tube.length_m;
  const cr = Math.cos(a * s) * Math.cosh(b * s);
  const ci = Math.sin(a * s) * Math.sinh(b * s);
  const sr = Math.sin(a * length) * Math.cosh(b * length);
  const si = -Math.cos(a * length) * Math.sinh(b * length);
  const d = sr * sr + si * si;
  const qr = (cr * sr + ci * si) / d;
  const qi = (ci * sr - cr * si) / d;
  return [tube.drive_pa * qi, -tube.drive_pa * qr];
}

/** `Re[p̂·e^{iφ}]`: the pressure as a strobe lamp shows it at `phase`. */
export function pressurePa(tube: Tube, hz: number, xM: number, phase: number): number {
  const p = pressure(tube, hz, xM);
  return p[0] * Math.cos(phase) - p[1] * Math.sin(phase);
}

// ── the flames ──────────────────────────────────────────────────────────────

/** `K(m)` and `E(m)` by the arithmetic–geometric mean, `0 ≤ m < 1`. */
export function elliptic(m: number): [number, number] {
  if (!(m >= 0 && m < 1)) throw new Error("the parameter lies in [0, 1)");
  let a = 1.0;
  let b = Math.sqrt(1 - m);
  let c = Math.sqrt(m);
  let weight = 0.5;
  let total = weight * c * c;
  for (let i = 0; i < AGM_STEPS; i++) {
    if (c === 0) break;
    const next = [(a + b) / 2, Math.sqrt(a * b), (a - b) / 2];
    a = next[0];
    b = next[1];
    c = next[2];
    weight *= 2;
    total += weight * c * c;
  }
  const k = Math.PI / (2 * a);
  return [k, k * (1 - total)];
}

/** `⟨√max(0, 1 + r·sin θ)⟩`: a hole's flow, and its flame's height, as a share
 *  of those without sound, where the sound swings `ratio` times the gas pressure. */
export function flow(ratio: number): number {
  if (ratio < 0) throw new Error("a swing is no less than nothing");
  if (ratio <= 1) {
    const m = (2 * ratio) / (1 + ratio);
    const e = m === 1 ? 1.0 : elliptic(m)[1];
    return (2 / Math.PI) * Math.sqrt(1 + ratio) * e;
  }
  const q = (1 + ratio) / (2 * ratio);
  const [k, e] = elliptic(q);
  return (2 / Math.PI) * Math.sqrt(2 * ratio) * (e - (1 - q) * k);
}

function golden(f: (x: number) => number, lo: number, hi: number): number {
  let a = lo;
  let b = hi;
  let c = b - GOLDEN * (b - a);
  let d = a + GOLDEN * (b - a);
  let fc = f(c);
  let fd = f(d);
  for (let i = 0; i < SEARCH_STEPS; i++) {
    if (fc >= fd) {
      b = d;
      d = c;
      fd = fc;
      c = b - GOLDEN * (b - a);
      fc = f(c);
    } else {
      a = c;
      c = d;
      fc = fd;
      d = a + GOLDEN * (b - a);
      fd = f(d);
    }
  }
  return (a + b) / 2;
}

function turn(): number {
  let lo = 2.0;
  let hi = 10.0;
  for (let i = 0; i < SEARCH_STEPS; i++) {
    const mid = (lo + hi) / 2;
    if (flow(mid) < 1) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The swing, as a share of the gas pressure, where a flame is lowest, and how low. */
export const LOWEST_RATIO = golden((r) => -flow(r), 1.0, 3.0);
export const LOWEST_FLOW = flow(LOWEST_RATIO);
/** The swing from which a flame stands taller than one without sound. */
export const TURN_RATIO = turn();

/** The holes, from the loudspeaker: about every `HOLE_SPACING_M`. */
export function holesM(tube: Tube): number[] {
  const count = Math.max(1, Math.floor(tube.length_m / HOLE_SPACING_M + 0.5));
  return Array.from({ length: count }, (_, j) => ((j + 0.5) * tube.length_m) / count);
}

/** The flame at `xM`, as a share of its height without sound. */
export function flame(tube: Tube, hz: number, xM: number): number {
  if (!burns(tube)) throw new Error("air does not burn");
  return flow(amplitudePa(tube, hz, xM) / tube.gas_pa);
}

/** Every hole's flame, from the loudspeaker on. */
export const flames = (tube: Tube, hz: number) => holesM(tube).map((x) => flame(tube, hz, x));

/** How many flames stand taller than their neighbours. */
export function tallFlames(tube: Tube, hz: number): number {
  const row = flames(tube, hz);
  const last = row.length - 1;
  return row.filter((h, i) => (i === 0 || h > row[i - 1]) && (i === last || h >= row[i + 1])).length;
}

/** The engine's `RubensFigures`. */
export interface RubensFigures {
  sound_m_s: number;
  fundamental_hz: number;
  half_waves: number;
  nearest: number;
  nearest_hz: number;
  half_wave_m: number;
  end_pa: number;
  end_db: number;
  end_ratio: number;
  tallest: number | null;
  shortest: number | null;
  tall: number | null;
  tall_at_nodes: boolean | null;
  gulping: boolean | null;
}

/** The page's numbers for `tube` sounded at `hz`. */
export function figures(tube: Tube, hz: number): RubensFigures {
  const end = amplitudePa(tube, hz, tube.length_m);
  const fitting = halfWaves(tube, hz);
  const nearest = Math.max(1, Math.floor(fitting + 0.5));
  let tallest: number | null = null;
  let shortest: number | null = null;
  let tall: number | null = null;
  let atNodes: boolean | null = null;
  let gulping: boolean | null = null;
  if (burns(tube)) {
    const row = flames(tube, hz);
    tallest = Math.max(...row);
    shortest = Math.min(...row);
    tall = tallFlames(tube, hz);
    const swings = holesM(tube).map((x) => amplitudePa(tube, hz, x));
    const quiet = Math.min(...swings);
    const loud = Math.max(...swings);
    atNodes = flow(quiet / tube.gas_pa) >= flow(loud / tube.gas_pa);
    gulping = loud > tube.gas_pa;
  }
  return {
    sound_m_s: soundMS(tube),
    fundamental_hz: modeHz(tube, 1),
    half_waves: fitting,
    nearest,
    nearest_hz: modeHz(tube, nearest),
    half_wave_m: halfWaveM(tube, hz),
    end_pa: end,
    end_db: 20 * Math.log10(end / Math.sqrt(2) / REFERENCE_PA),
    end_ratio: end / tube.gas_pa,
    tallest,
    shortest,
    tall,
    tall_at_nodes: atNodes,
    gulping,
  };
}
