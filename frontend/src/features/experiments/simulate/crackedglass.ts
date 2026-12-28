/**
 * The glass that hot water cracks, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/thermal_shock.py`: how heat
 * walks through a glass wall, how hard the side that lags behind is pulled, and when that is more than the glass bears; held to it by
 * `simulate.test.ts`.
 *
 * Why here: the wall's colours follow the clock and the sliders at once. A change to the model is made in Python first.
 */

export const KIND_NAMES = ["soda", "boro"] as const;
export type KindName = (typeof KIND_NAMES)[number];

interface Kind {
  expansion: number;
  young_mpa: number;
  poisson: number;
  density: number;
  heat_capacity: number;
  conductivity: number;
}

const KINDS: Record<KindName, Kind> = {
  soda: { expansion: 9e-6, young_mpa: 70000, poisson: 0.2, density: 2500, heat_capacity: 720, conductivity: 1 },
  boro: { expansion: 3.3e-6, young_mpa: 63000, poisson: 0.2, density: 2230, heat_capacity: 830, conductivity: 1.2 },
};

const SPOON_KG = 0.03;
const STEEL_C = 466;
const ROOM_C = 20;
const WATER_C = 4181;
const GLASSFUL_KG = 0.2;

const TERMS = 120;
const FOLLOWED = 3;
export const PLACES = 41;

export const WALL: readonly [number, number] = [1, 12];
export const DEGREES: readonly [number, number] = [0, 100];
export const TRANSFER: readonly [number, number] = [300, 3000];
export const STRENGTH: readonly [number, number] = [5, 50];

/** The engine's `Setup`. */
export interface Setup {
  wall_mm: number;
  glass_c: number;
  water_c: number;
  transfer: number;
  strength_mpa: number;
  kind: KindName;
  spoon: boolean;
}

/** The engine's `Shock`. */
export interface Shock {
  roots: readonly number[];
  shares: readonly number[];
  unit_s: number;
  full_mpa: number;
  water_c: number;
  peak_s: number;
}

/** The engine's `Moment`. */
export interface Moment {
  temps_c: readonly number[];
  stress_mpa: readonly number[];
}

/** The engine's `GlassFigures`. */
export interface GlassFigures {
  biot: number;
  peak_mpa: number;
  peak_s: number;
  end_s: number;
  crack_s: number | null;
  bears_k: number;
  spoon_k: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the wall, mm,", s.wall_mm, WALL],
    ["the glass, °C,", s.glass_c, DEGREES],
    ["the water, °C,", s.water_c, DEGREES],
    ["the heat transfer, W/(m²·K),", s.transfer, TRANSFER],
    ["the strength, MPa,", s.strength_mpa, STRENGTH],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} is from ${least} to ${most}`);
  }
  if (!(s.kind in KINDS)) throw new Error("the glass is soda or boro");
}

const biot = (s: Setup) => (s.transfer * s.wall_mm) / 1000 / KINDS[s.kind].conductivity;

function roots(bi: number): number[] {
  const found: number[] = [];
  for (let n = 0; n <= TERMS; n += 1) {
    let low = n * Math.PI;
    let high = (n + 0.5) * Math.PI;
    for (let i = 0; i < 60; i += 1) {
      const middle = (low + high) / 2;
      if (middle * Math.sin(middle - n * Math.PI) < bi * Math.cos(middle - n * Math.PI)) low = middle;
      else high = middle;
    }
    found.push((low + high) / 2);
  }
  return found;
}

function modes(betas: readonly number[], place: number, lessMean: boolean): number[] {
  let sum = 0;
  const shares = betas.slice(0, -1).map((beta) => {
    const weight = (2 * Math.sin(beta)) / (beta + Math.sin(beta) * Math.cos(beta));
    const mean = lessMean ? Math.sin(beta) / beta : 0;
    const share = weight * (Math.cos(beta * place) - mean);
    sum += share;
    return share;
  });
  shares.push((lessMean ? 0 : 1) - sum);
  return shares;
}

const left = (betas: readonly number[], shares: readonly number[], fourier: number) =>
  betas.reduce((sum, beta, i) => sum + shares[i] * Math.exp(-beta * beta * fourier), 0);

function peak(betas: readonly number[], shares: readonly number[]): number {
  const slopes = betas.map((beta, i) => -beta * beta * shares[i]);
  let low = Math.log(1e-4);
  let high = Math.log(10);
  for (let i = 0; i < 60; i += 1) {
    const middle = (low + high) / 2;
    if (left(betas, slopes, Math.exp(middle)) > 0) low = middle;
    else high = middle;
  }
  return Math.exp((low + high) / 2);
}

/** The water and the cold spoon once they have come to one temperature. */
function mixed(waterC: number, waterKg: number): number {
  const spoon = SPOON_KG * STEEL_C;
  const water = waterKg * WATER_C;
  return (water * waterC + spoon * ROOM_C) / (water + spoon);
}

const perDegree = ({ young_mpa, expansion, poisson }: Kind) => (young_mpa * expansion) / (1 - poisson);

export function shock(s: Setup): Shock {
  checkSetup(s);
  const kind = KINDS[s.kind];
  const betas = roots(biot(s));
  const water = s.spoon ? mixed(s.water_c, GLASSFUL_KG) : s.water_c;
  const hot = water >= s.glass_c;
  const outward = modes(betas, hot ? 0 : 1, true);
  const shares = hot ? outward : outward.map((share) => -share);
  const unit = ((s.wall_mm / 1000) ** 2 * kind.density * kind.heat_capacity) / kind.conductivity;
  return {
    roots: betas,
    shares,
    unit_s: unit,
    full_mpa: perDegree(kind) * Math.abs(water - s.glass_c),
    water_c: water,
    peak_s: unit * peak(betas, shares),
  };
}

export const tension = (k: Shock, seconds: number) =>
  k.full_mpa * Math.max(0, left(k.roots, k.shares, seconds / k.unit_s));

function crack(s: Setup, k: Shock): number | null {
  if (tension(k, k.peak_s) < s.strength_mpa) return null;
  let low = 0;
  let high = k.peak_s;
  for (let i = 0; i < 50; i += 1) {
    const middle = (low + high) / 2;
    if (tension(k, middle) < s.strength_mpa) low = middle;
    else high = middle;
  }
  return high;
}

export function moment(s: Setup, k: Shock, seconds: number): Moment {
  const fourier = seconds / k.unit_s;
  const sign = k.water_c >= s.glass_c ? 1 : -1;
  const places = Array.from({ length: PLACES }, (_, i) => 1 - i / (PLACES - 1));
  return {
    temps_c: places.map(
      (place) => k.water_c + (s.glass_c - k.water_c) * left(k.roots, modes(k.roots, place, false), fourier),
    ),
    stress_mpa: places.map((place) => sign * k.full_mpa * left(k.roots, modes(k.roots, place, true), fourier)),
  };
}

export function figures(s: Setup, k: Shock): GlassFigures {
  return {
    biot: biot(s),
    peak_mpa: tension(k, k.peak_s),
    peak_s: k.peak_s,
    end_s: FOLLOWED * k.peak_s,
    crack_s: crack(s, k),
    bears_k: s.strength_mpa / (perDegree(KINDS[s.kind]) * left(k.roots, k.shares, k.peak_s / k.unit_s)),
    spoon_k: s.water_c - mixed(s.water_c, GLASSFUL_KG),
  };
}

export function byThickness(s: Setup, walls: readonly number[]): number[] {
  return walls.map((wall_mm) => {
    const k = shock({ ...s, wall_mm });
    return tension(k, k.peak_s);
  });
}
