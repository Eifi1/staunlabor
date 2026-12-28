/**
 * Embers underfoot, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/ember_contact.py`: a bare sole on glowing
 * embers and on a block of steel, granite or aluminium as hot, for the time of one step; held to it by `simulate.test.ts`.
 *
 * Why here: the two cuts and their curves follow the clock frame by frame and the sliders at once. A change to the model is made in Python first.
 */

import { contactC, depthM, effusivity, heatJM2, type Material } from "./contact";

export type Block = "steel" | "granite" | "aluminium";

export const SKIN_C = 32;
const LOOK_M = 1e-4;
export const BED_C = [200, 600] as const;
export const STEP_S = [0.1, 2] as const;
export const WOOD_KG_M3 = [300, 900] as const;

const SKIN: Material = { conductivity: 0.4, density: 1000, heat_capacity: 2500 };
const BLOCKS: Readonly<Record<Block, Material>> = {
  steel: { conductivity: 14.644, density: 7920, heat_capacity: 502 },
  granite: { conductivity: 2.51, density: 2650, heat_capacity: 837 },
  aluminium: { conductivity: 225.94, density: 2698, heat_capacity: 921 },
};
const CHAR_W_MK = 0.09;
const CHAR_J_KG_K = 1200;
const CHAR_SHARE = 0.33;

/** The engine's `Setup`: the block beside the embers, both beds' temperature, °C, the step, s, and the dry wood's density, kg/m³. */
export interface Setup {
  block: Block;
  bed_c: number;
  step_s: number;
  wood_kg_m3: number;
}

/** The engine's `Touch`: a sole on one bed. */
export interface Touch {
  effusivity: number;
  contact_c: number;
  below_c: number;
  heat_j_m2: number;
  drawn_m: number;
}

/** The engine's `Figures`: both beds a time into the step. */
export interface FirewalkFigures {
  ember: Touch;
  block: Touch;
  times: number;
  same_s: number;
  same_c: number;
}

const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!(setup.block in BLOCKS)) throw new Error(`no block of ${setup.block}`);
  if (!within(setup.bed_c, BED_C)) throw new Error("the beds are 200 to 600 °C hot");
  if (!within(setup.step_s, STEP_S)) throw new Error("a step lasts 0.1 to 2 s");
  if (!within(setup.wood_kg_m3, WOOD_KG_M3)) throw new Error("dry wood weighs 300 to 900 kg/m³");
}

/** Python's `math.erfc` for `z ≥ 0`: the series up to 2.5, the continued fraction beyond. */
function erfc(z: number): number {
  if (z < 2.5) {
    let term = z;
    let total = z;
    for (let n = 1; term > 1e-17 * total; n++) {
      term *= (2 * z * z) / (2 * n + 1);
      total += term;
    }
    return 1 - (2 / Math.sqrt(Math.PI)) * Math.exp(-z * z) * total;
  }
  let deep = z;
  for (let k = 100; k > 0; k--) deep = z + k / 2 / deep;
  return Math.exp(-z * z) / (Math.sqrt(Math.PI) * deep);
}

function ember(woodKgM3: number): Material {
  return { conductivity: CHAR_W_MK, density: CHAR_SHARE * woodKgM3, heat_capacity: CHAR_J_KG_K };
}

/** What lies under the sole: the embers, or the reader's block. */
export function bedOf(setup: Setup, embers: boolean): Material {
  return embers ? ember(setup.wood_kg_m3) : BLOCKS[setup.block];
}

/** The temperature `xM` below the skin's surface, or, with `xM` negative, that far inside the bed, °C. */
export function profileC(bed: Material, bedC: number, xM: number, tS: number): number {
  const [side, ownC] = xM >= 0 ? [SKIN, SKIN_C] : [bed, bedC];
  if (tS <= 0) return ownC;
  const touchC = contactC(bed, bedC, SKIN, SKIN_C);
  return ownC + (touchC - ownC) * erfc(Math.abs(xM) / depthM(side, tS));
}

function touch(bed: Material, bedC: number, tS: number): Touch {
  const touchC = contactC(bed, bedC, SKIN, SKIN_C);
  return {
    effusivity: effusivity(bed),
    contact_c: touchC,
    below_c: profileC(bed, bedC, LOOK_M, tS),
    heat_j_m2: heatJM2(bed, bedC, touchC, tS),
    drawn_m: depthM(bed, tS),
  };
}

/** The page's numbers `tS` into the step. */
export function figures(setup: Setup, tS: number): FirewalkFigures {
  checkSetup(setup);
  if (!(tS >= 0 && tS <= setup.step_s)) throw new Error("the time lies within the step");
  const block = bedOf(setup, false);
  const onEmbers = touch(bedOf(setup, true), setup.bed_c, tS);
  const onBlock = touch(block, setup.bed_c, tS);
  const rise = onEmbers.contact_c - SKIN_C;
  const times = (onBlock.contact_c - SKIN_C) / rise;
  return {
    ember: onEmbers,
    block: onBlock,
    times,
    same_s: setup.step_s / times ** 2,
    same_c: onEmbers.contact_c + (rise * effusivity(SKIN)) / effusivity(block),
  };
}
