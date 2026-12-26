/**
 * The fence that sings back, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/picket_echo.py` — the way to
 * every picket, when its echo is back, how much of the spacing lies along the line of sight, the tone two neighbours make and the
 * page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and claps, and the drawing, the chart and the sound follow at once. Closed forms, no time
 * loop. Not ported: the exhibit's fence, which the page takes from the defaults. A change to the model is made in Python first.
 */

export const SOUND_M_S = 343.0;
export const HEARING_HZ = 20_000.0;
const MOST_PICKETS = 1200;

/** The engine's `Fence`: from picket to picket, m; how many; the clapper in front of the fence's line, m; the first picket along it, m. */
export interface Fence {
  spacing_m: number;
  pickets: number;
  distance_m: number;
  beside_m: number;
}

/** The engine's `FenceFigures`. */
export interface FenceFigures {
  first_s: number;
  last_s: number;
  span_s: number;
  first_hz: number;
  middle_hz: number;
  last_hz: number;
  floor_hz: number;
  unheard: number;
  length_m: number;
}

const within = (v: number, lowest: number, highest: number) => Number.isFinite(v) && v >= lowest && v <= highest;

/** The engine's `Fence.__post_init__`: the same bounds, the same refusals. */
function checkFence(f: Fence): void {
  if (!within(f.spacing_m, 0.03, 1)) throw new Error("spacing_m must be 0.03 to 1");
  if (!Number.isInteger(f.pickets) || !within(f.pickets, 2, MOST_PICKETS)) {
    throw new Error(`pickets must be a whole number from 2 to ${MOST_PICKETS}`);
  }
  if (!within(f.distance_m, 0, 100)) throw new Error("distance_m must be 0 to 100");
  if (!within(f.beside_m, 0, 100)) throw new Error("beside_m must be 0 to 100");
  if (Math.hypot(f.distance_m, f.beside_m) < 0.5) throw new Error("the first picket must be at least 0.5 m away");
}

/** `r_n = √(a² + x_n²)`: from the clapper to picket `n`, the first being 0. */
export function pathM(f: Fence, n: number): number {
  return Math.hypot(f.distance_m, f.beside_m + n * f.spacing_m);
}

/** `2·r_n/c`: when every picket's echo is back, after the clap. */
export function arrivalsS(f: Fence): number[] {
  return Array.from({ length: f.pickets }, (_, n) => (2 * pathM(f, n)) / SOUND_M_S);
}

/** `sin θ = (x_n + x_{n+1})/(r_n + r_{n+1})`: how much of the spacing lies along the line of sight. */
function sight(f: Fence, n: number): number {
  const along = 2 * f.beside_m + (2 * n + 1) * f.spacing_m;
  return along / (pathM(f, n) + pathM(f, n + 1));
}

/** `c/(2·d·sin θ)`: the tone the echoes of pickets `n` and `n + 1` make. */
export function pitchHz(f: Fence, n: number): number {
  if (!Number.isInteger(n) || !within(n, 0, f.pickets - 2)) {
    throw new Error(`a pair of pickets is one of 0 to ${f.pickets - 2}`);
  }
  return SOUND_M_S / (2 * f.spacing_m * sight(f, n));
}

/** The page's numbers for `f`. */
export function figures(f: Fence): FenceFigures {
  checkFence(f);
  const times = arrivalsS(f);
  const pairs = f.pickets - 1;
  const tones = Array.from({ length: pairs }, (_, n) => pitchHz(f, n));
  const last = times[times.length - 1];
  return {
    first_s: times[0],
    last_s: last,
    span_s: last - times[0],
    first_hz: tones[0],
    middle_hz: tones[Math.floor(pairs / 2)],
    last_hz: tones[pairs - 1],
    floor_hz: SOUND_M_S / (2 * f.spacing_m),
    unheard: tones.filter((tone) => tone > HEARING_HZ).length,
    length_m: pairs * f.spacing_m,
  };
}
