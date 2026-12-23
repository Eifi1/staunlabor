/**
 * Through the wall, in the browser: a port of
 * `backend/staunlabor/domain/experiments/quantum_tunnel.py` — the share of a
 * wave of one energy that gets through a wall, that share averaged over the
 * packet, the packet's run by Crank and Nicolson's rule, where electrons are
 * found, the ball beside it and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the wave is redrawn at every frame, and the sliders move the wall.
 * The complex numbers are written out as two arrays, `re` and `im`; the order of
 * the sums is the engine's. Not ported: the tennis ball's noughts, which the page
 * only quotes. A change to the model is made in Python first.
 */

export const HBAR_J_S = 1.054571817e-34;
export const HBAR_EV_FS = 0.6582119569;
export const ELECTRON_KG = 9.1093837139e-31;
export const HBAR2_M = ((HBAR_J_S * HBAR_EV_FS * 1e-15) / ELECTRON_KG) * 1e18;
export const SIGMA_NM = 1.5;
export const START_NM = -9.0;
export const END_NM = 9.0;
export const LEFT_NM = -18.0;
export const RIGHT_NM = 16.0;
export const CELL_NM = 0.025;
export const CELLS = 1360;
export const FIRST = 720;
export const STEP_FS = 0.02;
export const SPREADS = 6;
export const STRIPS = 1200;
export const TENTH_NM = 0.1;
export const LEAST_EV = 1.0;
export const MOST_EV = 10.0;
export const MOST_NM = 1.0;

const STEP = 0x6d2b79f5;

/** The engine's `Wall`: the electron's energy and the wall's height in eV, its thickness in nm. */
export interface Wall {
  energy_ev: number;
  height_ev: number;
  width_nm: number;
}

/** The engine's list of complex numbers, one a cell. */
export interface Psi {
  re: Float64Array;
  im: Float64Array;
}

/** The engine's `Grid`: the hop (it has no real part) and each cell's divisor and factor. */
export interface Grid {
  hop: number;
  divide: Psi;
  back: Psi;
}

/** The engine's `TunnelFigures`. */
export interface TunnelFigures {
  kappa_per_nm: number | null;
  share: number;
  packet_share: number;
  above: number;
  tenth: number | null;
  speed_nm_fs: number;
  wavelength_nm: number;
  run_fs: number;
}

function checkWall({ energy_ev, height_ev, width_nm }: Wall): void {
  const fits = (value: number) => Number.isFinite(value) && value >= LEAST_EV && value <= MOST_EV;
  if (!fits(energy_ev)) throw new Error(`the electron's energy is ${LEAST_EV} to ${MOST_EV} eV`);
  if (!fits(height_ev)) throw new Error(`the wall's height is ${LEAST_EV} to ${MOST_EV} eV`);
  if (!(Number.isFinite(width_nm) && width_nm >= CELL_NM * 0.999 && width_nm <= MOST_NM * 1.001))
    throw new Error(`the wall is ${CELL_NM} to ${MOST_NM} nm thick`);
  const cells = width_nm / CELL_NM;
  if (Math.abs(cells - Math.round(cells)) > 1e-6)
    throw new Error(`the wall is a whole number of cells of ${CELL_NM} nm`);
}

/** The first cell past the wall. */
const past = (wall: Wall) => FIRST + Math.round(wall.width_nm / CELL_NM);

const waveNumber = (energyEv: number) => Math.sqrt((2 * energyEv) / HBAR2_M);

/** The share of a wave of one energy that gets through a wall that rises at once. */
export function through(energyEv: number, heightEv: number, widthNm: number): number {
  if (!(energyEv > 0 && heightEv >= 0 && widthNm >= 0))
    throw new Error("an energy above naught, a wall of naught or more");
  if (energyEv === heightEv) return 1 / (1 + (widthNm * widthNm * heightEv) / (2 * HBAR2_M));
  const k = waveNumber(Math.abs(heightEv - energyEv));
  const turn = energyEv < heightEv ? Math.sinh(k * widthNm) : Math.sin(k * widthNm);
  return 1 / (1 + (heightEv * heightEv * turn * turn) / (4 * energyEv * Math.abs(heightEv - energyEv)));
}

/** What a tenth of a nanometre deep in the wall lets through, for the energy missing. */
export function layerShare(missingEv: number): number {
  return Math.exp(-2 * waveNumber(missingEv) * TENTH_NM);
}

/** `through` averaged over the packet, and which part of it had more energy than the wall is high. */
export function packetShare(wall: Wall): readonly [number, number] {
  const middle = waveNumber(wall.energy_ev);
  const spread = 1 / (2 * SIGMA_NM);
  let total = 0;
  let above = 0;
  let weight = 0;
  for (let i = 0; i <= STRIPS; i++) {
    const z = SPREADS * ((2 * i) / STRIPS - 1);
    const k = middle + z * spread;
    const g = Math.exp((-z * z) / 2) * (i === 0 || i === STRIPS ? 0.5 : 1);
    const energy = (k * k * HBAR2_M) / 2;
    const part = g * through(energy, wall.height_ev, wall.width_nm);
    weight += g;
    total += part;
    if (energy > wall.height_ev) above += part;
  }
  return [total / weight, above / total];
}

const speed = (wall: Wall) => (HBAR2_M / HBAR_EV_FS) * waveNumber(wall.energy_ev);

/** The steps of a run. */
export function runSteps(wall: Wall): number {
  return Math.round((END_NM - START_NM) / speed(wall) / STEP_FS);
}

const blank = (): Psi => ({ re: new Float64Array(CELLS), im: new Float64Array(CELLS) });

/** The step's equations, their sweep upwards worked out once. */
export function grid(wall: Wall): Grid {
  checkWall(wall);
  const k = waveNumber(wall.energy_ev) * CELL_NM;
  const kinetic = wall.energy_ev / (2 * (1 - Math.cos(k)));
  const q = waveNumber(Math.abs(wall.height_ev - wall.energy_ev)) * CELL_NM;
  const inside = wall.height_ev > wall.energy_ev ? Math.cosh(q) : Math.cos(q);
  const height = 2 * kinetic * (inside - Math.cos(k));
  const half = STEP_FS / (2 * HBAR_EV_FS);
  const hop = -half * kinetic;
  const last = past(wall);
  const divide = blank();
  const back = blank();
  let [br, bi] = [0, 0];
  for (let j = 0; j < CELLS; j++) {
    // own − hop·before, the hop being i·hop.
    const re = 1 + hop * bi;
    const im = half * (2 * kinetic + (j >= FIRST && j < last ? height : 0)) - hop * br;
    const size = re * re + im * im;
    divide.re[j] = re / size;
    divide.im[j] = -im / size;
    br = -hop * divide.im[j];
    bi = hop * divide.re[j];
    back.re[j] = br;
    back.im[j] = bi;
  }
  return { hop, divide, back };
}

/** The middle of cell `j`, from the wall's near face. */
export const cellNm = (j: number) => LEFT_NM + (j + 0.5) * CELL_NM;

/** The packet at its start. */
export function begin(wall: Wall): Psi {
  checkWall(wall);
  const k = waveNumber(wall.energy_ev);
  const psi = blank();
  let sum = 0;
  for (let j = 0; j < CELLS; j++) {
    const x = cellNm(j) - START_NM;
    const size = Math.exp(-((x / (2 * SIGMA_NM)) ** 2));
    psi.re[j] = size * Math.cos(k * x);
    psi.im[j] = size * Math.sin(k * x);
    sum += psi.re[j] * psi.re[j] + psi.im[j] * psi.im[j];
  }
  const size = Math.sqrt(sum);
  for (let j = 0; j < CELLS; j++) {
    psi.re[j] /= size;
    psi.im[j] /= size;
  }
  return psi;
}

/** `count` steps of Crank and Nicolson on from `psi`, which stays as it is. */
export function advance({ hop, divide, back }: Grid, psi: Psi, count: number): Psi {
  const re = Float64Array.from(psi.re);
  const im = Float64Array.from(psi.im);
  const swept = blank();
  for (let n = 0; n < count; n++) {
    let [br, bi] = [0, 0];
    for (let j = 0; j < CELLS; j++) {
      const pr = re[j] + hop * bi;
      const pi = im[j] - hop * br;
      br = pr * divide.re[j] - pi * divide.im[j];
      bi = pr * divide.im[j] + pi * divide.re[j];
      swept.re[j] = br;
      swept.im[j] = bi;
    }
    let [ar, ai] = [0, 0];
    for (let j = CELLS - 1; j >= 0; j--) {
      const nr = swept.re[j] - (back.re[j] * ar - back.im[j] * ai);
      ai = swept.im[j] - (back.re[j] * ai + back.im[j] * ar);
      ar = nr;
      re[j] = 2 * ar - re[j];
      im[j] = 2 * ai - im[j];
    }
  }
  return { re, im };
}

/** `|ψ|²` cell by cell: the chance of finding the electron in each. */
export function chances({ re, im }: Psi): Float64Array {
  return re.map((r, j) => r * r + im[j] * im[j]);
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The cells in which `count` electrons are found, from the chance numbers `first` on. */
export function look(found: Float64Array, seed: number, first: number, count: number): number[] {
  if (!(seed >= 0 && seed <= 0xffffffff && first >= 0 && count >= 0))
    throw new Error("a seed of 32 bits, and naught or more electrons");
  const sums = new Float64Array(CELLS);
  let sum = 0;
  for (let j = 0; j < CELLS; j++) sums[j] = sum += found[j];
  return Array.from({ length: count }, (_, i) => {
    const aim = draw(seed, first + i) * sum;
    let [low, high] = [0, CELLS - 1];
    while (low < high) {
      const middle = (low + high) >> 1;
      if (sums[middle] > aim) high = middle;
      else low = middle + 1;
    }
    return low;
  });
}

/** Whether a cell lies past the wall. */
export const isBehind = (wall: Wall, cell: number) => cell >= past(wall);

/** Where a ball with the electron's energy is, `tFs` after the start. */
export function ballNm(wall: Wall, tFs: number): number {
  const way = START_NM + speed(wall) * tFs;
  if (way <= 0) return way;
  if (wall.energy_ev < wall.height_ev) return -way;
  const slower = Math.sqrt(1 - wall.height_ev / wall.energy_ev);
  if (way * slower <= wall.width_nm) return way * slower;
  return wall.width_nm + way - wall.width_nm / slower;
}

export function figures(wall: Wall): TunnelFigures {
  checkWall(wall);
  const { energy_ev: e, height_ev: v, width_nm: a } = wall;
  const share = through(e, v, a);
  const [packet, above] = packetShare(wall);
  return {
    kappa_per_nm: v > e ? waveNumber(v - e) : null,
    share,
    packet_share: packet,
    above,
    tenth: v > e ? share / through(e, v, a + TENTH_NM) : null,
    speed_nm_fs: speed(wall),
    wavelength_nm: (2 * Math.PI) / waveNumber(e),
    run_fs: runSteps(wall) * STEP_FS,
  };
}
