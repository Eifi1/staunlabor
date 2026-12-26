/**
 * The brown crust, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/bread_crust.py`: half a loaf in layers of a
 * millimetre, heated in the oven or in boiling water, drying from outside and browning by Arrhenius's law; held to it by `simulate.test.ts`.
 *
 * Why here: the loaf follows the sliders at once. The whole run is stepped through when a setting changes; the drawing then reads between
 * its half minutes (`momentAt`, the page's own). A change to the model is made in Python first.
 */

const GAS_J_MOLK = 8.314;
const KELVIN = 273.15;
const SIGMA_W_M2K4 = 5.67e-8;
const BROWNING_PER_S = 42000;
const BROWNING_J_MOL = 64151;
const DOUGH_KG_M3 = 402;
const DOUGH_WATER = 0.58;
const DOUGH_J_KGK = 2489;
const CONDUCTIVITY_W_MK = 0.18;
const LATENT_J_KG = 2.33e6;
const START_C = 24;
const AIR_W_M2K = 10;
const EMISSIVITY = 0.9;
const POT_W_M2K = 1000;
const WATER_J_KGK = 4184;
export const BOIL_C = 100;
export const DEPTH_MM = 30;
const STEP_S = 0.5;
const SAMPLE_S = 30;

const DRY_KG_M3 = DOUGH_KG_M3 / (1 + DOUGH_WATER);
const DRY_J_M3K = DOUGH_KG_M3 * DOUGH_J_KGK - DRY_KG_M3 * DOUGH_WATER * WATER_J_KGK;

export type Way = "oven" | "pot";
export const WAYS: readonly Way[] = ["oven", "pot"];
export const OVEN_C: readonly [number, number] = [150, 250];
export const WATER: readonly [number, number] = [0.1, 0.8];
export const MINUTES: readonly [number, number] = [5, 60];
const PACE_C: readonly [number, number] = [0, 300];

/** The engine's `Setup`. */
export interface Setup {
  way: Way;
  oven_c: number;
  water: number;
  minutes: number;
}

/** The engine's `Moment`. */
export interface Moment {
  surface_c: number;
  surface_brown: number;
  dry_mm: number;
  layers_c: readonly number[];
  layers_brown: readonly number[];
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!WAYS.includes(s.way)) throw new Error(`the way is one of ${WAYS.join(", ")}`);
  const bounds: [string, number, readonly [number, number]][] = [
    ["the oven, °C,", s.oven_c, OVEN_C],
    ["the water", s.water, WATER],
    ["the time, minutes,", s.minutes, MINUTES],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} is ${least} to ${most}`);
  }
}

/** How fast crust browns, the share of what is left to brown, per second. */
function pace(celsius: number): number {
  if (!(celsius >= PACE_C[0] && celsius <= PACE_C[1])) {
    throw new Error(`the temperature, °C, is ${PACE_C[0]} to ${PACE_C[1]}`);
  }
  return BROWNING_PER_S * Math.exp(-BROWNING_J_MOL / (GAS_J_MOLK * (celsius + KELVIN)));
}

/** How many times as fast as at 100 °C crust browns. */
export function timesFaster(celsius: number): number {
  return pace(celsius) / pace(BOIL_C);
}

/** How long crust kept at a temperature takes to be half brown, minutes. */
export function halfBrownMin(celsius: number): number {
  return Math.log(2) / pace(celsius) / 60;
}

/** The engine's `_Loaf`: half a loaf in layers; it changes as the time passes. */
class Loaf {
  private readonly setup: Setup;
  private readonly wet: number;
  private readonly celsius: number[];
  private readonly left: number[];
  private readonly browned: number[];
  private surfaceC = START_C;
  private surfaceBrowned = 0;

  constructor(setup: Setup) {
    this.setup = setup;
    this.wet = DRY_KG_M3 * setup.water;
    this.celsius = Array<number>(DEPTH_MM).fill(START_C);
    this.left = Array<number>(DEPTH_MM).fill(this.wet);
    this.browned = Array<number>(DEPTH_MM).fill(0);
  }

  /** How far a layer's temperature lies under its top and above its bottom, m: in the middle, or at the front while it boils. */
  private reach(i: number): [number, number] {
    if (this.left[i] > 0 && this.celsius[i] >= BOIL_C) {
      const dried = 1 - this.left[i] / this.wet;
      return [dried * 1e-3, (1 - dried) * 1e-3];
    }
    return [0.5e-3, 0.5e-3];
  }

  /** The heat through the face, W/m²; sets the face's temperature. */
  private heatIn(depth: number): number {
    let around = BOIL_C;
    let transfer = POT_W_M2K;
    if (this.setup.way === "oven") {
      around = this.setup.oven_c;
      const hot = around + KELVIN;
      const cool = this.surfaceC + KELVIN;
      transfer = AIR_W_M2K + EMISSIVITY * SIGMA_W_M2K4 * (hot * hot + cool * cool) * (hot + cool);
    }
    const flow = (around - this.celsius[0]) / (1 / transfer + depth / CONDUCTIVITY_W_MK);
    this.surfaceC = around - flow / transfer;
    // The layer is reckoned from its middle; its face, still wet, boils before that and gets no hotter.
    if (this.left[0] >= this.wet) this.surfaceC = Math.min(this.surfaceC, BOIL_C);
    return flow;
  }

  step(): void {
    let [top, under] = this.reach(0);
    let flow = this.heatIn(top);
    for (let i = 0; i < DEPTH_MM; i += 1) {
      let onward = 0;
      if (i + 1 < DEPTH_MM) {
        const [next, after] = this.reach(i + 1);
        top = next;
        onward = (CONDUCTIVITY_W_MK * (this.celsius[i] - this.celsius[i + 1])) / (under + top);
        under = after;
      }
      this.warm(i, ((flow - onward) * STEP_S) / 1e-3);
      flow = onward;
    }
    this.surfaceBrowned += pace(this.surfaceC) * STEP_S;
  }

  /** Gives a layer its heat, J/m³: it warms up to 100 °C, boils its water away, then warms on. */
  private warm(i: number, jouleM3: number): void {
    const capacity = DRY_J_M3K + this.left[i] * WATER_J_KGK;
    let celsius = this.celsius[i] + jouleM3 / capacity;
    if (this.left[i] > 0 && celsius > BOIL_C) {
      this.left[i] -= ((celsius - BOIL_C) * capacity) / LATENT_J_KG;
      celsius = BOIL_C;
      if (this.left[i] <= 0) {
        celsius -= (this.left[i] * LATENT_J_KG) / DRY_J_M3K;
        this.left[i] = 0;
      }
    }
    this.celsius[i] = celsius;
    this.browned[i] += pace(celsius) * STEP_S;
  }

  now(): Moment {
    return {
      surface_c: this.surfaceC,
      surface_brown: 1 - Math.exp(-this.surfaceBrowned),
      dry_mm: this.left.reduce((sum, left) => sum + (1 - left / this.wet), 0),
      layers_c: [...this.celsius],
      layers_brown: this.browned.map((b) => 1 - Math.exp(-b)),
    };
  }
}

/** The loaf every half minute, from the start to the end of its time. */
export function bake(setup: Setup): readonly Moment[] {
  checkSetup(setup);
  const loaf = new Loaf(setup);
  const moments = [loaf.now()];
  const each = Math.round(SAMPLE_S / STEP_S);
  for (let i = 0; i < Math.round((setup.minutes * 60) / SAMPLE_S); i += 1) {
    for (let j = 0; j < each; j += 1) loaf.step();
    moments.push(loaf.now());
  }
  return moments;
}

/** The loaf at a minute of its run, a straight line between the half minutes; the end past the end. */
export function momentAt(moments: readonly Moment[], minute: number): Moment {
  const at = Math.min(moments.length - 1, Math.max(0, (minute * 60) / SAMPLE_S));
  const before = moments[Math.floor(at)];
  const after = moments[Math.ceil(at)];
  const mix = (a: number, b: number) => a + (b - a) * (at % 1);
  return {
    surface_c: mix(before.surface_c, after.surface_c),
    surface_brown: mix(before.surface_brown, after.surface_brown),
    dry_mm: mix(before.dry_mm, after.dry_mm),
    layers_c: before.layers_c.map((c, i) => mix(c, after.layers_c[i])),
    layers_brown: before.layers_brown.map((b, i) => mix(b, after.layers_brown[i])),
  };
}
