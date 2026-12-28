/**
 * The drop that defies the hammer, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/prince_rupert.py`: a ball of
 * hot glass cooling in water, shell by shell, the squeeze and the pull that stay in it, how deep the squeezed skin is in the head and in the
 * tail, and whether a crack gets through it; held to it by `simulate.test.ts`.
 *
 * Why here: the drop's colours and the stress curve follow the quench and the sliders at once. A change to the model is made in Python first.
 */

const EXPANSION = 9e-6;
const YOUNG_MPA = 70000;
const POISSON = 0.2;
const DENSITY = 2500;
const HEAT_CAPACITY = 720;
const CONDUCTIVITY = 1;
const BENDING_MPA = 45;
const MELT_SHRINKS = 3;
export const HOT_C = 1000;
const WATER_C = 20;
export const FREEZE_C = 564;
const CRACK_M_S = 2084;
const LENGTH_MM = 100;
export const ROD_SHARE = (1 - 1 / Math.sqrt(2)) / 2;

export const SHELLS = 60;
const STEPS = 600;
const KEEP = 5;
const REST = 1e-4;

export const HEAD: readonly [number, number] = [5, 15];
export const TAIL: readonly [number, number] = [0.5, 3];
export const COOLING: readonly [number, number] = [100, 3000];
export const DEPTH: readonly [number, number] = [0.05, 3];

/** The engine's `Setup`. */
export interface Setup {
  head_mm: number;
  tail_mm: number;
  cooling: number;
  depth_mm: number;
}

/** The engine's `Moment`. */
export interface Moment {
  seconds: number;
  temps_c: readonly number[];
  stress_mpa: readonly number[];
  surface_mpa: number;
}

/** The engine's `Quench`. */
export interface Quench {
  moments: readonly Moment[];
  frozen_s: number;
}

/** The engine's `DropFigures`. */
export interface DropFigures {
  squeeze_mpa: number;
  pull_mpa: number;
  head_skin_mm: number;
  tail_skin_mm: number;
  head_bursts: boolean;
  tail_bursts: boolean;
  bears_mpa: number;
  frozen_s: number;
  burst_us: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the head, mm,", s.head_mm, HEAD],
    ["the tail, mm,", s.tail_mm, TAIL],
    ["the cooling, W/(m²·K),", s.cooling, COOLING],
    ["the crack, mm,", s.depth_mm, DEPTH],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} is from ${least} to ${most}`);
  }
}

const EDGES = Array.from({ length: SHELLS + 1 }, (_, i) => i / SHELLS);
const MIDDLES = Array.from({ length: SHELLS }, (_, i) => (i + 0.5) / SHELLS);
const VOLUMES = Array.from({ length: SHELLS }, (_, i) => (EDGES[i + 1] ** 3 - EDGES[i] ** 3) / 3);

function cooled(temps: readonly number[], step: number, biot: number): number[] {
  const last = SHELLS - 1;
  const out = step / (1 / biot + 0.5 / SHELLS);
  const upper: number[] = [];
  const right: number[] = [];
  for (let i = 0; i < SHELLS; i += 1) {
    const inner = step * EDGES[i] ** 2 * SHELLS;
    const outer = i < last ? step * EDGES[i + 1] ** 2 * SHELLS : 0;
    const loss = i === last ? out : 0;
    const before = i ? upper[i - 1] : 0;
    const given = i ? right[i - 1] : 0;
    const pivot = VOLUMES[i] + inner + outer + loss + inner * before;
    upper.push(-outer / pivot);
    right.push((VOLUMES[i] * temps[i] + loss * WATER_C + inner * given) / pivot);
  }
  for (let i = last - 1; i >= 0; i -= 1) right[i] -= upper[i] * right[i + 1];
  return right;
}

function addStress(radial: number[], hoop: number[], change: readonly number[], solid: number): void {
  if (solid === SHELLS) return;
  const stretch = YOUNG_MPA / (1 - 2 * POISSON);
  const shear = (2 * YOUNG_MPA) / (1 + POISSON);
  const heat = (2 * EXPANSION * YOUNG_MPA) / (1 - POISSON);
  let whole = 0;
  const upto = new Array<number>(SHELLS).fill(0);
  for (let i = solid; i < SHELLS; i += 1) {
    upto[i] = whole + (change[i] * (MIDDLES[i] ** 3 - EDGES[i] ** 3)) / 3;
    whole += change[i] * VOLUMES[i];
  }
  let bend = 0;
  let melt = 0;
  if (solid) {
    const front = EDGES[solid] ** 3;
    let shrunk = 0;
    for (let i = 0; i < solid; i += 1) shrunk += 3 * change[i] * VOLUMES[i];
    bend = (stretch * MELT_SHRINKS * EXPANSION * shrunk) / (shear + stretch);
    melt = heat * whole + shear * bend * (1 - 1 / front);
  }
  const even = heat * whole + shear * bend;
  for (let i = 0; i < solid; i += 1) {
    radial[i] += melt;
    hoop[i] += melt;
  }
  for (let i = solid; i < SHELLS; i += 1) {
    const cube = MIDDLES[i] ** 3;
    const held = (shear * bend + heat * upto[i]) / cube;
    radial[i] += even - held;
    hoop[i] += even + held / 2 - (heat / 2) * change[i];
  }
}

function surface(hoop: readonly number[], solid: number): number {
  return solid <= SHELLS - 2 ? 1.5 * hoop[SHELLS - 1] - 0.5 * hoop[SHELLS - 2] : hoop[SHELLS - 1];
}

export function quench(headMm: number, cooling: number): Quench {
  const radius = headMm / 2000;
  const biot = (cooling * radius) / CONDUCTIVITY;
  const unit = (radius ** 2 * DENSITY * HEAT_CAPACITY) / CONDUCTIVITY;
  const pace = 1 / (1 / (3 * biot) + 1 / Math.PI ** 2);
  let temps = new Array<number>(SHELLS).fill(HOT_C);
  const radial = new Array<number>(SHELLS).fill(0);
  const hoop = new Array<number>(SHELLS).fill(0);
  const moments: Moment[] = [{ seconds: 0, temps_c: temps, stress_mpa: [...hoop], surface_mpa: 0 }];
  let solid = SHELLS;
  let time = 0;
  let frozen = 0;
  for (let n = 1; n <= STEPS; n += 1) {
    const after = -Math.log(1 - ((1 - REST) * n) / STEPS) / pace;
    const cooler = cooled(temps, after - time, biot);
    while (solid && cooler[solid - 1] <= FREEZE_C) {
      solid -= 1;
      if (solid === 0) frozen = unit * (time + ((temps[0] - FREEZE_C) / (temps[0] - cooler[0])) * (after - time));
    }
    const before = temps;
    addStress(
      radial,
      hoop,
      cooler.map((now, i) => now - before[i]),
      solid,
    );
    temps = cooler;
    time = after;
    if (n % KEEP === 0) {
      moments.push({
        seconds: unit * time,
        temps_c: temps,
        stress_mpa: [...hoop],
        surface_mpa: surface(hoop, solid),
      });
    }
  }
  return { moments, frozen_s: frozen };
}

function skinMm(headMm: number, cold: Moment): number {
  let i = SHELLS - 1;
  while (cold.stress_mpa[i] < 0) i -= 1;
  const pulled = cold.stress_mpa[i];
  const squeezed = cold.stress_mpa[i + 1];
  return (headMm / 2) * (1 - MIDDLES[i] - pulled / (pulled - squeezed) / SHELLS);
}

export function figures(s: Setup, course: Quench): DropFigures {
  checkSetup(s);
  const cold = course.moments[course.moments.length - 1];
  const head = skinMm(s.head_mm, cold);
  const tail = ROD_SHARE * s.tail_mm;
  return {
    squeeze_mpa: -cold.surface_mpa,
    pull_mpa: cold.stress_mpa[0],
    head_skin_mm: head,
    tail_skin_mm: tail,
    head_bursts: s.depth_mm >= head,
    tail_bursts: s.depth_mm >= tail,
    bears_mpa: BENDING_MPA - cold.surface_mpa,
    frozen_s: course.frozen_s,
    burst_us: (1000 * LENGTH_MM) / CRACK_M_S,
  };
}
