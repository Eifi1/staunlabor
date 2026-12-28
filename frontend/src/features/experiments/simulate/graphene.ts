/**
 * Layers of graphene in the light, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/graphene_sheet.py` —
 * the shares let through, swallowed and thrown back, the screen's grey, the stack's thickness and mass — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the windows follow the slider at once. Not ported: the page's start, which comes with the defaults. A change to the model is
 * made in Python first.
 */

import { encode } from "./shadows";

/** The bounds: the number of layers. */
export const LAYERS = [1, 1000] as const;
const ALPHA = 7.2973525643e-3;
const LAYER_NM = 0.335;
const BOND_NM = 0.142;
const LIGHT_NM = 550;
const CARBON_G_MOL = 12.011;
const AVOGADRO = 6.02214076e23;

/** The engine's `Setup`. */
export interface Setup {
  layers: number;
}

/** The engine's `Figures`. */
export interface GrapheneFigures {
  through: number;
  swallowed: number;
  reflected: number;
  missing: number;
  grey: number;
  screen_missing: number;
  thickness_nm: number;
  mass_mg_m2: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ layers }: Setup): void {
  if (!Number.isInteger(layers)) throw new Error("layers must be a whole number");
  if (layers < LAYERS[0] || layers > LAYERS[1]) throw new Error(`layers must be ${LAYERS[0]} to ${LAYERS[1]}`);
}

/** The shares let through and thrown back, counted from the far side, where only light going out is left. */
function shares(layers: number): readonly [number, number] {
  const turn = (2 * Math.PI * LAYER_NM) / LIGHT_NM;
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const step = Math.PI * ALPHA;
  let [er, ei, hr, hi] = [1, 0, 1, 0];
  for (let layer = 0; layer < layers; layer++) {
    if (layer > 0) [er, ei, hr, hi] = [c * er + s * hi, c * ei - s * hr, c * hr + s * ei, c * hi - s * er];
    hr += step * er;
    hi += step * ei;
  }
  const arriving = (er + hr) ** 2 + (ei + hi) ** 2;
  return [4 / arriving, ((er - hr) ** 2 + (ei - hi) ** 2) / arriving];
}

/** The light of a screen's grey, as a share of white's. */
function lightOf(grey: number): number {
  const level = grey / 255;
  return level <= 0.04045 ? level / 12.92 : ((level + 0.055) / 1.055) ** 2.4;
}

/** What the page says of a stack. */
export function figures(setup: Setup): GrapheneFigures {
  checkSetup(setup);
  const [through, reflected] = shares(setup.layers);
  const grey = Math.floor(255 * encode(through) + 0.5);
  const layerMgM2 = ((2 * CARBON_G_MOL) / AVOGADRO / (1.5 * Math.sqrt(3) * BOND_NM ** 2)) * 1e21;
  return {
    through,
    swallowed: 1 - through - reflected,
    reflected,
    missing: 1 - through,
    grey,
    screen_missing: 1 - lightOf(grey),
    thickness_nm: LAYER_NM * setup.layers,
    mass_mg_m2: layerMgM2 * setup.layers,
  };
}
