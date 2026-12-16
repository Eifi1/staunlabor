/**
 * The vibrating drumhead, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/drum_membrane.py` — Bessel's function
 * by its series and its zeros by halving, the modes' tones, shapes, nodal
 * lines and norms, the ladder below five times the lowest, what a strike gives
 * each mode, how fast a swing seems under a flashing lamp and the membrane at
 * the last flash as weights on the modes' shapes — held to it by
 * `simulate.test.ts`. Not ported: `driven` and `struck_swing`, the weights
 * summed point by point, which the page's views do on their own grids.
 *
 * Why here: the reader moves the tension and the lamp's rate and taps the
 * membrane, and the drawing follows every frame. Closed forms, no time loop:
 * the picture is the membrane at the last flash. Not ported: the exhibit's
 * membrane and the page's start, which the page takes from the defaults. A
 * change to the model is made in Python first.
 */

export const LADDER_TOP = 5.0;
export const MOST_ORDER = 10;
export const MOST_X = 20.0;
export const STILL = 1e-9;
export const STRIKE_MOST = 0.95;
const SCAN = 0.25;

/** The engine's `Membrane`: the radius, the tension per metre of edge, the mass per area. */
export interface Membrane {
  radius_m: number;
  tension_n_m: number;
  density_kg_m2: number;
}

/** A mode: `m` nodal diameters, `n` nodal circles with the rim. */
export type Mode = readonly [number, number];

/** The engine's `DrumFigures`. */
export interface DrumFigures {
  wave_speed_m_s: number;
  fundamental_hz: number;
  frequency_hz: number;
  ratio: number;
  seen_hz: number;
  still: boolean;
  ladder_hz: number[];
  ladder_seen_hz: number[];
}

function orderOk(m: number): void {
  if (!Number.isInteger(m) || m < 0 || m > MOST_ORDER) {
    throw new Error(`an order is a whole number from 0 to ${MOST_ORDER}`);
  }
}

function countOk(n: number): void {
  if (!Number.isInteger(n) || n < 1) throw new Error("a zero, a mode's circles, is counted from 1");
}

export function besselJ(m: number, x: number): number {
  orderOk(m);
  if (!(Number.isFinite(x) && x >= 0 && x <= MOST_X)) throw new Error(`the series is used from 0 to ${MOST_X}`);
  const half = x / 2;
  let term = 1.0;
  for (let k = 1; k <= m; k++) term *= half / k;
  let total = term;
  let k = 0;
  while (term !== 0) {
    k += 1;
    term *= (-half * half) / (k * (k + m));
    if (Math.abs(term) <= 1e-17 * Math.abs(total) && k > half) break;
    total += term;
  }
  return total;
}

function halved(m: number, lo: number, hi: number, atLo: number): number {
  for (;;) {
    const mid = 0.5 * (lo + hi);
    if (mid <= lo || mid >= hi) return mid;
    const value = besselJ(m, mid);
    if (value === 0) return mid;
    if (value > 0 === atLo > 0) {
      lo = mid;
      atLo = value;
    } else {
      hi = mid;
    }
  }
}

const zeros = new Map<string, number>();

/** `j_mn`, as the engine finds it: a scan in quarters, then halving; kept once found. */
export function besselZero(m: number, n: number): number {
  orderOk(m);
  countOk(n);
  const key = `${m},${n}`;
  const known = zeros.get(key);
  if (known !== undefined) return known;
  let x = SCAN;
  let before = besselJ(m, SCAN);
  let seen = 0;
  for (;;) {
    const after = besselJ(m, x + SCAN);
    if (after > 0 !== before > 0) {
      seen += 1;
      if (seen === n) {
        const j = halved(m, x, x + SCAN, before);
        zeros.set(key, j);
        return j;
      }
    }
    x += SCAN;
    before = after;
  }
}

export function waveSpeedMS(membrane: Membrane): number {
  return Math.sqrt(membrane.tension_n_m / membrane.density_kg_m2);
}

export function frequencyHz(membrane: Membrane, m: number, n: number): number {
  return (besselZero(m, n) * waveSpeedMS(membrane)) / (2 * Math.PI * membrane.radius_m);
}

export function ratio(m: number, n: number): number {
  return besselZero(m, n) / besselZero(0, 1);
}

let ladderKept: Mode[] | null = null;

/** Every mode below `LADDER_TOP` times the lowest, lowest first. */
export function ladder(): Mode[] {
  if (ladderKept) return ladderKept;
  const top = LADDER_TOP * besselZero(0, 1);
  const found: [number, number, number][] = [];
  for (let m = 0; besselZero(m, 1) < top; m++) {
    for (let n = 1; besselZero(m, n) < top; n++) found.push([besselZero(m, n), m, n]);
  }
  found.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  ladderKept = found.map(([, m, n]) => [m, n] as const);
  return ladderKept;
}

export function nodalCircles(m: number, n: number): number[] {
  return Array.from({ length: n - 1 }, (_, i) => besselZero(m, i + 1) / besselZero(m, n));
}

export function nodalDiameters(m: number): number[] {
  orderOk(m);
  return Array.from({ length: m }, (_, i) => ((2 * i + 1) * Math.PI) / (2 * m));
}

export function shape(m: number, n: number, rho: number, angle: number): number {
  if (!(rho >= 0 && rho <= 1)) throw new Error("a place on the membrane lies within the rim");
  return besselJ(m, besselZero(m, n) * rho) * Math.cos(m * angle);
}

export function normSq(m: number, n: number): number {
  const edge = besselJ(m + 1, besselZero(m, n));
  const tail = edge * edge;
  return m === 0 ? Math.PI * tail : (Math.PI / 2) * tail;
}

function strikeOk(rho0: number): void {
  if (!(Number.isFinite(rho0) && rho0 >= 0 && rho0 <= STRIKE_MOST)) {
    throw new Error(`a strike lands from the middle to ${STRIKE_MOST} of the radius`);
  }
}

export function struck(rho0: number): number[] {
  strikeOk(rho0);
  return ladder().map(([m, n]) => shape(m, n, rho0, 0.0) / (normSq(m, n) * besselZero(m, n)));
}

export function shares(rho0: number): number[] {
  const steps = ladder();
  const swings = struck(rho0).map((b, i) => Math.abs(b) * Math.sqrt(normSq(steps[i][0], steps[i][1])));
  const largest = Math.max(...swings);
  return swings.map((s) => s / largest);
}

function flashesOk(flashHz: number): void {
  if (!(Number.isFinite(flashHz) && flashHz >= 0.5 && flashHz <= 5000)) {
    throw new Error("the lamp flashes 0.5 to 5000 times a second");
  }
}

export function seenHz(frequency: number, flashHz: number): number {
  flashesOk(flashHz);
  if (!(Number.isFinite(frequency) && frequency >= 0)) throw new Error("a swing has a frequency of naught or more");
  const n = Math.floor(frequency / flashHz + 0.5);
  return Math.abs(frequency - n * flashHz);
}

export function lastFlashS(tS: number, flashHz: number): number {
  flashesOk(flashHz);
  if (!(Number.isFinite(tS) && tS >= 0)) throw new Error("time is counted from naught on");
  return Math.floor(tS * flashHz) / flashHz;
}

/** The engine's `_turn`: `2π` times the part of a period `f·t` reaches past its last whole one. */
function turn(frequency: number, tS: number): number {
  const cycles = frequency * tS;
  return 2 * Math.PI * (cycles - Math.floor(cycles));
}

/** `cos(2π·f_mn·t)`: how much of its widest swing the mode, driven alone, has at `t_s`. */
export function drivenWeight(membrane: Membrane, m: number, n: number, tS: number): number {
  return Math.cos(turn(frequencyHz(membrane, m, n), tS));
}

/** `b_mn·sin(2π·f_mn·t)` for each mode of the ladder: the membrane after a blow, as weights on the shapes. */
export function struckWeights(membrane: Membrane, rho0: number, tS: number): number[] {
  const b = struck(rho0);
  return ladder().map(([m, n], i) => b[i] * Math.sin(turn(frequencyHz(membrane, m, n), tS)));
}

export function figures(membrane: Membrane, m: number, n: number, flashHz: number): DrumFigures {
  const f = frequencyHz(membrane, m, n);
  const seen = seenHz(f, flashHz);
  const tones = ladder().map(([mm, nn]) => frequencyHz(membrane, mm, nn));
  return {
    wave_speed_m_s: waveSpeedMS(membrane),
    fundamental_hz: frequencyHz(membrane, 0, 1),
    frequency_hz: f,
    ratio: ratio(m, n),
    seen_hz: seen,
    still: seen < STILL * flashHz,
    ladder_hz: tones,
    ladder_seen_hz: tones.map((tone) => seenHz(tone, flashHz)),
  };
}
