/**
 * Two mirrors that attract each other in empty space, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/casimir_force.py` — perfect mirrors' force, the share of it metal mirrors keep, the gap at which
 * the lower one just hangs, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader closes the gap, and the drawing, the chart and the figures follow at once. One double sum over 24 by 12 nodes, no
 * time loop. Not ported: the exhibit's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const PLANCK_J_S = 6.62607015e-34;
const LIGHT_M_S = 299_792_458.0;
export const AIR_PA = 101_325.0;
const G0 = 9.80665;
const SILICON_KG_M3 = 2329.085;
const AREA_M2 = 1e-4;
const PLASMA_NM = { aluminium: 107.0, gold: 136.0 } as const;
const NODES_K = 24;
const NODES_U = 12;
const MOST_K = 30.0;
const HALVINGS = 45;

export type Metal = keyof typeof PLASMA_NM;
export type Mirror = "perfect" | Metal;
export const MIRRORS: readonly Mirror[] = ["perfect", "aluminium", "gold"];
/** The share left of the perfect mirrors' force from measured optical data: the gap, nm, and the share. */
export const OPTICAL: Readonly<Record<Metal, readonly (readonly [number, number])[]>> = {
  aluminium: [
    [100, 0.55],
    [500, 0.85],
    [3000, 0.96],
  ],
  gold: [
    [100, 0.48],
    [500, 0.81],
    [3000, 0.96],
  ],
};
/** The page's bounds: the gap, nm, and the hanging mirror's thickness, µm. */
export const GAP_NM = [10, 3000] as const;
export const THICK_UM = [1, 10_000] as const;

/** The engine's `Setup`: what the mirrors are made of, the gap, nm, and the hanging mirror's thickness, µm. */
export interface Setup {
  mirror: Mirror;
  gap_nm: number;
  thick_um: number;
}

/** The engine's `Figures`. */
export interface ForceFigures {
  pressure_pa: number;
  air_share: number;
  kept: number;
  force_n: number;
  weight_pa: number;
  times: number;
  holds: boolean;
  hold_nm: number;
  longest_nm: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!MIRRORS.includes(setup.mirror)) throw new Error(`no such mirror: ${setup.mirror}`);
  if (!(setup.gap_nm >= GAP_NM[0] && setup.gap_nm <= GAP_NM[1])) {
    throw new Error(`gap_nm must be ${GAP_NM[0]} to ${GAP_NM[1]}`);
  }
  if (!(setup.thick_um >= THICK_UM[0] && setup.thick_um <= THICK_UM[1])) {
    throw new Error(`thick_um must be ${THICK_UM[0]} to ${THICK_UM[1]}`);
  }
}

/** Gauss and Legendre's nodes and weights on 0 to 1. */
function nodes(n: number): readonly (readonly [number, number])[] {
  return Array.from({ length: n }, (_, i) => {
    let x = Math.cos((Math.PI * (i + 1 - 0.25)) / (n + 0.5));
    let slope = 1;
    for (let round = 0; round < 8; round++) {
      let [before, now] = [1, x];
      for (let k = 2; k <= n; k++) [before, now] = [now, ((2 * k - 1) * x * now - (k - 1) * before) / k];
      slope = (n * (x * now - before)) / (x * x - 1);
      x -= now / slope;
    }
    return [(1 + x) / 2, 1 / ((1 - x * x) * slope * slope)] as const;
  });
}

const ALONG = nodes(NODES_K);
const ACROSS = nodes(NODES_U);

/** `P = πhc/(480 d⁴)`: how hard two perfect mirrors press together, Pa. */
export function perfectPa(gapNm: number): number {
  return (Math.PI * PLANCK_J_S * LIGHT_M_S) / (480 * (gapNm * 1e-9) ** 4);
}

/** `η`: the share of the perfect mirrors' force these have at this gap. */
export function kept(mirror: Mirror, gapNm: number): number {
  if (mirror === "perfect") return 1;
  const plasma = (2 * Math.PI * gapNm) / PLASMA_NM[mirror];
  let total = 0;
  for (const [s, along] of ALONG) {
    const k = MOST_K * s * s;
    const root = Math.sqrt(plasma * plasma + k * k);
    const grown = Math.exp(2 * k);
    const across = ((root - k) / (root + k)) ** 2;
    let inner = across / (grown - across);
    for (const [v, weight] of ACROSS) {
      const square = (k * v * v) ** 2;
      const metal = k * (square + plasma * plasma);
      const upright = ((root * square - metal) / (root * square + metal)) ** 2;
      inner += (upright / (grown - upright)) * 2 * v * weight;
    }
    total += k ** 3 * inner * 2 * MOST_K * s * along;
  }
  return (120 / Math.PI ** 4) * total;
}

/** The widest gap at which the force is at least the weight, nm. */
function holdNm(mirror: Mirror, weightPa: number): number {
  let [low, high] = [Math.log(GAP_NM[0]), Math.log(GAP_NM[1])];
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    const gap = Math.exp(middle);
    if (perfectPa(gap) * kept(mirror, gap) >= weightPa) low = middle;
    else high = middle;
  }
  return Math.exp(low);
}

/** The page's numbers for these mirrors at this gap. */
export function figures(setup: Setup): ForceFigures {
  checkSetup(setup);
  const share = kept(setup.mirror, setup.gap_nm);
  const pressure = perfectPa(setup.gap_nm) * share;
  const weight = SILICON_KG_M3 * G0 * setup.thick_um * 1e-6;
  return {
    pressure_pa: pressure,
    air_share: pressure / AIR_PA,
    kept: share,
    force_n: pressure * AREA_M2,
    weight_pa: weight,
    times: pressure / weight,
    holds: pressure >= weight,
    hold_nm: holdNm(setup.mirror, weight),
    longest_nm: 2 * setup.gap_nm,
  };
}
