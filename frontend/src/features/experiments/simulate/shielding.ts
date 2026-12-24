/**
 * What stops radiation, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/radiation_shield.py` — the range of americium's
 * alphas, how fast yttrium's betas thin out and where the last of them end, NIST's
 * coefficients for caesium's gammas, the shares that get through a plate, the depths drawn
 * ray by ray from a seed (Mulberry32) and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: rays fly without a pause while the reader changes the plate. Not ported: what
 * distance does and the energies the page never sets, which only the engine's tests and the
 * prose use. A change to the model is made in Python first.
 */

export type Ray = "alpha" | "beta" | "gamma";
export type MaterialName = "air" | "paper" | "water" | "aluminium" | "concrete" | "lead";

export const RAYS: readonly Ray[] = ["alpha", "beta", "gamma"];
export const ALPHA_MEV = 5.486;
export const BETA_MEV = 2.2814;
export const GAMMA_MEV = 0.6617;
export const ALPHA_ROWS_MEV = [5.0, 5.5] as const;
export const GAMMA_ROWS_MEV = [0.5, 0.6, 0.8, 1.0, 1.25] as const;
export const THUMMEL = [15.2, 1.485] as const;
export const KATZ_PENFOLD = [0.412, 1.265, 0.0954] as const;

/** The engine's `Material`. */
interface Material {
  density: number;
  alpha_g: readonly [number, number];
  beta_factor: number;
  gamma: readonly number[];
}

export const MATERIALS: Record<MaterialName, Material> = {
  air: {
    density: 1.205e-3,
    alpha_g: [4.331e-3, 5.01e-3],
    beta_factor: 0.969082,
    gamma: [8.712e-2, 8.055e-2, 7.074e-2, 6.358e-2, 5.687e-2],
  },
  paper: {
    density: 0.8,
    alpha_g: [3.824e-3, 4.431e-3],
    beta_factor: 0.958526,
    gamma: [9.255e-2, 8.557e-2, 7.515e-2, 6.756e-2, 6.042e-2],
  },
  water: {
    density: 1.0,
    alpha_g: [3.733e-3, 4.318e-3],
    beta_factor: 0.999167,
    gamma: [9.687e-2, 8.956e-2, 7.865e-2, 7.072e-2, 6.323e-2],
  },
  aluminium: {
    density: 2.699,
    alpha_g: [5.748e-3, 6.6e-3],
    beta_factor: 1.1329,
    gamma: [8.445e-2, 7.802e-2, 6.841e-2, 6.146e-2, 5.496e-2],
  },
  concrete: {
    density: 2.3,
    alpha_g: [5.229e-3, 6.011e-3],
    beta_factor: 1.085425,
    gamma: [8.915e-2, 8.236e-2, 7.227e-2, 6.495e-2, 5.807e-2],
  },
  lead: {
    density: 11.35,
    alpha_g: [1.575e-2, 1.791e-2],
    beta_factor: 1.719341,
    gamma: [1.614e-1, 1.248e-1, 8.87e-2, 7.102e-2, 5.876e-2],
  },
};

export const LEAST_MM = 0.01;
export const MOST_MM = 1000.0;
export const MOST_SENT = 20_000;

/** The engine's `Plate`. */
export interface Plate {
  material: MaterialName;
  thickness_mm: number;
}

/** The engine's `ShieldingFigures`. */
export interface ShieldingFigures {
  mass_g_cm2: number;
  alpha_share: number;
  beta_share: number;
  gamma_share: number;
  alpha_end_mm: number;
  beta_end_mm: number;
  beta_half_mm: number;
  gamma_half_mm: number;
  halvings: number;
}

type Point = readonly [number, number];

/** The engine's `Plate.__post_init__`: the same bounds, the same refusals. */
function checkPlate(p: Plate): void {
  if (!(p.material in MATERIALS)) throw new Error("a plate is of air, paper, water, aluminium, concrete or lead");
  if (!(p.thickness_mm >= LEAST_MM && p.thickness_mm <= MOST_MM)) {
    throw new Error(`a plate is ${LEAST_MM} to ${MOST_MM} mm thick`);
  }
}

function between(x: number, low: Point, high: Point): number {
  const share = Math.log(x / low[0]) / Math.log(high[0] / low[0]);
  return low[1] * Math.exp(share * Math.log(high[1] / low[1]));
}

function alphaRangeG(material: MaterialName): number {
  const [low, high] = MATERIALS[material].alpha_g;
  return between(ALPHA_MEV, [ALPHA_ROWS_MEV[0], low], [ALPHA_ROWS_MEV[1], high]);
}

function betaRangeG(): number {
  const [scale, power, bend] = KATZ_PENFOLD;
  return scale * BETA_MEV ** (power - bend * Math.log(BETA_MEV));
}

function betaPerG(material: MaterialName): number {
  const [scale, power] = THUMMEL;
  return (scale * MATERIALS[material].beta_factor) / BETA_MEV ** power;
}

function gammaPerG(material: MaterialName): number {
  const { gamma } = MATERIALS[material];
  const i = GAMMA_ROWS_MEV.findIndex((mev) => GAMMA_MEV <= mev);
  return between(GAMMA_MEV, [GAMMA_ROWS_MEV[i - 1], gamma[i - 1]], [GAMMA_ROWS_MEV[i], gamma[i]]);
}

/** The engine's `_law`: a kind's coefficient, cm²/g, and its range, g/cm². */
function law(ray: Ray, material: MaterialName): Point {
  if (ray === "alpha") return [0, alphaRangeG(material)];
  if (ray === "beta") return [betaPerG(material), betaRangeG()];
  return [gammaPerG(material), Infinity];
}

/** The share of a kind that gets through, on average. */
export function share(ray: Ray, p: Plate): number {
  const [perG, most] = law(ray, p.material);
  const mass = (MATERIALS[p.material].density * p.thickness_mm) / 10;
  return mass < most ? Math.exp(-perG * mass) : 0;
}

/** Mulberry32's draw number `k` from `seed`, in `[0, 1)`. */
function draw(seed: number, k: number): number {
  const state = (seed + Math.imul(k + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The engine's `depth_mm`, its law worked out once for many rays. */
function depths(ray: Ray, material: MaterialName, seed: number): (k: number) => number {
  const [perG, most] = law(ray, material);
  const { density } = MATERIALS[material];
  if (perG === 0) return () => (most / density) * 10;
  const lane = RAYS.indexOf(ray);
  return (k) => (Math.min(-Math.log1p(-draw(seed, RAYS.length * k + lane)) / perG, most) / density) * 10;
}

/** How deep the `k`-th ray of a kind would get in a plate without end, mm. */
export function depthMm(ray: Ray, material: MaterialName, seed: number, k: number): number {
  return depths(ray, material, seed)(k);
}

/** How many of the first `sent` rays of a kind get through the plate. */
export function passed(ray: Ray, p: Plate, sent: number, seed: number): number {
  if (!Number.isInteger(sent) || sent < 0 || sent > MOST_SENT) {
    throw new Error(`0 to ${MOST_SENT} rays of a kind are sent`);
  }
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new Error("a seed is a whole number of 32 bits");
  const depth = depths(ray, p.material, seed);
  let through = 0;
  for (let k = 0; k < sent; k += 1) if (depth(k) > p.thickness_mm) through += 1;
  return through;
}

/** What the page says of a plate. */
export function figures(p: Plate): ShieldingFigures {
  checkPlate(p);
  const { density } = MATERIALS[p.material];
  const half = (Math.log(2) / gammaPerG(p.material) / density) * 10;
  return {
    mass_g_cm2: (density * p.thickness_mm) / 10,
    alpha_share: share("alpha", p),
    beta_share: share("beta", p),
    gamma_share: share("gamma", p),
    alpha_end_mm: (alphaRangeG(p.material) / density) * 10,
    beta_end_mm: (betaRangeG() / density) * 10,
    beta_half_mm: (Math.log(2) / betaPerG(p.material) / density) * 10,
    gamma_half_mm: half,
    halvings: p.thickness_mm / half,
  };
}
