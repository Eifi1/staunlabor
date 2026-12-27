/**
 * Loud before it boils, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/simmering_kettle.py` — the share of a hot plate's heat that makes steam, how long
 * a steam bubble lasts in cooler water, and how loud all of them collapse — held to it by `simulate.test.ts`.
 *
 * Why here: the picture, the curve and the noise follow the water as it warms. No time loop: every temperature is worked
 * out by itself. A change to the model is made in Python first.
 */

export const START_C = 20;
export const BOILS_C = 100;
const PLATE_C = BOILS_C + 7;
const STEAM_KG_M3 = 0.5974;
const LATENT_J_KG = 2.2563e6;
const HEAT_J_KG_K = 4184;
const SKIN = (0.754 * 2.237e6 * 1.008e-3) / (2 * 25 * 3.0e-3);
const CONDUCTS = 0.67;
const EXPANDS = 0.64e-3;
const VISCOSITY = 354.5e-6 * 1.029e-3;
const DIFFUSES = (CONDUCTS * 1.029e-3) / 4194;
const CONVECTS = 0.14 * CONDUCTS * ((9.80665 * EXPANDS) / (VISCOSITY * DIFFUSES)) ** (1 / 3);
const WATER_KG = 1;
const PLATE_M = 0.15;
const PLATE_M2 = (Math.PI * PLATE_M ** 2) / 4;
/** How deep the water stands on the plate, m. */
export const DEPTH_M = WATER_KG / 1000 / PLATE_M2;
const RISE_M_S = 0.25;
/** The settings' ends: the kettle's power, W, and the bubbles' width, mm. */
export const POWERS_W = [500, 3000] as const;
export const BUBBLES_MM = [1, 4] as const;
const REFERENCE_W = 2000;

/** The engine's `Setup`: the kettle's power, W, a bubble's width as it leaves the plate, mm, and the water, °C. */
export interface Setup {
  power_w: number;
  bubble_mm: number;
  water_c: number;
}

/** The engine's `KettleFigures`. */
export interface KettleFigures {
  share: number;
  bubbles_s: number;
  level_db: number | null;
  life_ms: number | null;
  pitch_hz: number | null;
  rise_mm: number | null;
  surface: boolean;
  starts_c: number;
  loudest_c: number;
  loudest_db: number;
  boil_s: number;
  before_s: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(setup: Setup): void {
  if (!(setup.power_w >= POWERS_W[0] && setup.power_w <= POWERS_W[1])) {
    throw new Error("the kettle has 500 to 3000 W");
  }
  if (!(setup.bubble_mm >= BUBBLES_MM[0] && setup.bubble_mm <= BUBBLES_MM[1])) {
    throw new Error("a bubble is 1 to 4 mm wide");
  }
  if (!(setup.water_c >= START_C && setup.water_c <= BOILS_C)) throw new Error("the water is at 20 to 100 °C");
}

const reachK = (powerW: number) => (powerW / PLATE_M2 / CONVECTS) ** 0.75;

/** The share of the heat that makes steam, naught before the first bubble. */
const steamShare = (powerW: number, waterC: number) =>
  Math.max(0, 1 - ((PLATE_C - waterC) / reachK(powerW)) ** (4 / 3));

const noise = (powerW: number, waterC: number) => powerW * steamShare(powerW, waterC) * (BOILS_C - waterC) ** 3;

/** The water at which the kettle is loudest, °C, found by halving. */
function loudestC(powerW: number): number {
  const reach = reachK(powerW);
  let [low, high] = [PLATE_C - reach, BOILS_C];
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2;
    const steeper = ((4 / 3) * ((PLATE_C - middle) / reach) ** (1 / 3)) / reach;
    const climbs = steeper * (BOILS_C - middle) > 3 * steamShare(powerW, middle);
    [low, high] = climbs ? [middle, high] : [low, middle];
  }
  return (low + high) / 2;
}

const REFERENCE = noise(REFERENCE_W, loudestC(REFERENCE_W));

/** The loudness against the loudest moment at 2000 W, dB; `null` where no bubble collapses. */
export function levelDb(powerW: number, waterC: number): number | null {
  const made = noise(powerW, waterC);
  return made > 0 ? 10 * Math.log10(made / REFERENCE) : null;
}

/** How long a bubble lasts in water below the boiling point, s. */
const lifetimeS = (bubbleMm: number, waterC: number) =>
  (STEAM_KG_M3 * LATENT_J_KG * bubbleMm) / 1000 / (2 * SKIN * (BOILS_C - waterC));

export function figures(setup: Setup): KettleFigures {
  check(setup);
  const { power_w: power, bubble_mm, water_c: water } = setup;
  const share = steamShare(power, water);
  const loudest = loudestC(power);
  const level = levelDb(power, water);
  const life = level === null ? null : lifetimeS(bubble_mm, water);
  const rise = life === null ? null : RISE_M_S * life;
  const aKelvin = (WATER_KG * HEAT_J_KG_K) / power;
  const steamJ = (STEAM_KG_M3 * LATENT_J_KG * Math.PI * (bubble_mm / 1000) ** 3) / 6;
  return {
    share,
    bubbles_s: (power * share) / steamJ,
    level_db: level,
    life_ms: life === null ? null : 1000 * life,
    pitch_hz: life === null ? null : 1 / life,
    rise_mm: rise === null ? null : 1000 * Math.min(rise, DEPTH_M),
    surface: water >= BOILS_C || (rise !== null && rise >= DEPTH_M),
    starts_c: PLATE_C - reachK(power),
    loudest_c: loudest,
    loudest_db: 10 * Math.log10(noise(power, loudest) / REFERENCE),
    boil_s: aKelvin * (BOILS_C - START_C),
    before_s: aKelvin * (BOILS_C - loudest),
  };
}
