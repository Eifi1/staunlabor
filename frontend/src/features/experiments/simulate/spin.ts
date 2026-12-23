/**
 * Up or down, never between, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/stern_gerlach.py` — the push on a silver atom, how far
 * aside it lands, the chance at each magnet of the chain, how thickly the plate is covered, the
 * atoms drawn from a seed (Mulberry32) and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader turns the magnets and the atoms fly on at once. The page's start comes
 * with the defaults. A change to the model is made in Python first.
 */

export const BOHR_MAGNETON = 9.2740100783e-24;
export const BOLTZMANN = 1.380649e-23;
export const SILVER_KG = 107.8682 * 1.6605390666e-27;
export const ZERO_C = 273.15;
export const GRAVITY = 9.80665;
export const MAGNET_M = 0.035;
export const STRIP_MM = 0.06;
export const HALF_LENGTH_MM = 0.25;
export const GRADIENT_T_CM = 10.0;
export const OVEN_C = 1000.0;
export const MIDDLE_X = 1.6783469900166605;
export const MOST_MAGNETS = 3;
export const MOST_GRADIENT_T_CM = 20.0;
export const LEAST_OVEN_C = 970.0;
export const MOST_OVEN_C = 1300.0;
export const MOST_ATOMS = 100_000;

export type Kind = "atoms" | "arrows";
export const KINDS: readonly Kind[] = ["atoms", "arrows"];

/** The engine's `Setup`. */
export interface Setup {
  magnets: number;
  first_deg: number;
  second_deg: number;
  third_deg: number;
  kind: Kind;
  gradient_t_cm: number;
  oven_c: number;
}

/** The engine's `Flight`. */
export interface Flight {
  magnet: number;
  up: boolean;
  speed_m_s: number;
  place_mm: number | null;
}

/** The engine's `SpinFigures`. */
export interface SpinFigures {
  force_n: number;
  force_weights: number;
  speed_m_s: number;
  flight_us: number;
  deflection_mm: number;
  split_mm: number;
  atoms_middle: number;
  arrows_middle: number;
  shares: number[];
  arrive: number;
  plate_up: number;
  plate_down: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (![1, 2, MOST_MAGNETS].includes(s.magnets)) throw new Error(`the beam passes 1 to ${MOST_MAGNETS} magnets`);
  if ([s.first_deg, s.second_deg, s.third_deg].some((angle) => !(angle >= 0 && angle <= 180))) {
    throw new Error("a magnet is turned by 0 to 180 degrees");
  }
  if (!KINDS.includes(s.kind)) throw new Error("the beam is of atoms or of arrows");
  if (s.kind === "arrows" && s.magnets > 1) throw new Error("the arrows fly past one magnet only");
  if (!(s.gradient_t_cm >= 0 && s.gradient_t_cm <= MOST_GRADIENT_T_CM)) {
    throw new Error(`the field grows by 0 to ${MOST_GRADIENT_T_CM} T/cm`);
  }
  if (!(s.oven_c >= LEAST_OVEN_C && s.oven_c <= MOST_OVEN_C)) {
    throw new Error(`the oven has ${LEAST_OVEN_C} to ${MOST_OVEN_C} °C`);
  }
}

const forceN = (gradientTCm: number) => BOHR_MAGNETON * gradientTCm * 100;

const farMm = (gradientTCm: number, ovenC: number) =>
  ((forceN(gradientTCm) * MAGNET_M ** 2) / (4 * BOLTZMANN * (ovenC + ZERO_C))) * 1000;

const speedMs = (x: number, ovenC: number) => Math.sqrt((2 * BOLTZMANN * (ovenC + ZERO_C) * x) / SILVER_KG);

const deflectionMm = (gradientTCm: number, v: number) =>
  (((forceN(gradientTCm) / SILVER_KG) * (MAGNET_M / v) ** 2) / 2) * 1000;

export function upShare(beforeDeg: number, afterDeg: number): number {
  return (1 + Math.cos(((afterDeg - beforeDeg) * Math.PI) / 180)) / 2;
}

export function angles(s: Setup): number[] {
  return [s.first_deg, s.second_deg, s.third_deg].slice(0, s.magnets);
}

function shares(s: Setup): number[] {
  const turned = angles(s);
  return turned.map((angle, i) => (i === 0 ? 0.5 : upShare(turned[i - 1], angle)));
}

function middleShare(kind: Kind, gradientTCm: number, ovenC: number): number {
  const a = farMm(gradientTCm, ovenC) / STRIP_MM;
  if (kind === "atoms") return Math.exp(-a);
  return a > 0 ? -Math.expm1(-a) / a : 1;
}

function within(kind: Kind, placeMm: number, far: number): number {
  if (far === 0) return 1;
  if (placeMm === 0) return 0;
  const y = far / placeMm;
  if (kind === "atoms") return (1 + y) * Math.exp(-y);
  return (2 - (2 + y) * Math.exp(-y)) / y;
}

export function density(kind: Kind, placeMm: number, gradientTCm: number, ovenC: number): number {
  const far = farMm(gradientTCm, ovenC);
  const below = (z: number) => {
    const side = within(kind, Math.abs(z), far) / 2;
    return z < 0 ? -side : side;
  };
  return (below(placeMm + STRIP_MM / 2) - below(placeMm - STRIP_MM / 2)) / STRIP_MM;
}

/** Mulberry32 from `seed`: a function that gives the next draw in [0, 1). */
function draws(seed: number): () => number {
  if (!Number.isInteger(seed) || seed < 0 || seed >= 2 ** 32) throw new Error("a seed is a whole number of 32 bits");
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function burst(s: Setup, atoms: number, seed: number): Flight[] {
  checkSetup(s);
  if (!Number.isInteger(atoms) || atoms < 1 || atoms > MOST_ATOMS) {
    throw new Error(`a burst has 1 to ${MOST_ATOMS} atoms`);
  }
  const draw = draws(seed);
  const odds = shares(s);
  const far = farMm(s.gradient_t_cm, s.oven_c);
  const out: Flight[] = [];
  for (let k = 0; k < atoms; k += 1) {
    const x = Math.max(-Math.log1p(-draw()) - Math.log1p(-draw()), 1e-9);
    const start = (draw() - 0.5) * STRIP_MM;
    const speed_m_s = speedMs(x, s.oven_c);
    if (s.kind === "arrows") {
      const slant = 2 * draw() - 1;
      out.push({ magnet: 1, up: slant >= 0, speed_m_s, place_mm: start + (far * slant) / x });
      continue;
    }
    let magnet = 0;
    let up = true;
    while (up && magnet < s.magnets) {
      up = draw() < odds[magnet];
      magnet += 1;
    }
    const place_mm = magnet === s.magnets ? start + (up ? far : -far) / x : null;
    out.push({ magnet, up, speed_m_s, place_mm });
  }
  return out;
}

export function figures(s: Setup): SpinFigures {
  checkSetup(s);
  const push = forceN(s.gradient_t_cm);
  const v = speedMs(MIDDLE_X, s.oven_c);
  const aside = deflectionMm(s.gradient_t_cm, v);
  const odds = shares(s);
  const last = odds[odds.length - 1];
  const arrive = odds.slice(0, -1).reduce((all, share) => all * share, 1);
  return {
    force_n: push,
    force_weights: push / (SILVER_KG * GRAVITY),
    speed_m_s: v,
    flight_us: (MAGNET_M / v) * 1e6,
    deflection_mm: aside,
    split_mm: 2 * aside,
    atoms_middle: middleShare("atoms", s.gradient_t_cm, s.oven_c),
    arrows_middle: middleShare("arrows", s.gradient_t_cm, s.oven_c),
    shares: odds,
    arrive,
    plate_up: arrive * last,
    plate_down: arrive * (1 - last),
  };
}
