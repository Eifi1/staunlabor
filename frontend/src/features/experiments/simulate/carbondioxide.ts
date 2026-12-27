/**
 * The gas that swallows heat, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/co2_vibration.py`, held to it by `simulate.test.ts`: the ways a molecule of carbon
 * dioxide, nitrogen or oxygen swings, which of them the light takes hold of, and what they take from the ground's glow.
 *
 * Why here: the molecule swings at 60 frames a second and answers the sliders at once. Closed forms, no time loop. A change to
 * the model is made in Python first.
 */

const PLANCK_J_S = 6.62607015e-34;
const LIGHT_M_S = 299792458;
const BOLTZMANN_J_K = 1.380649e-23;
const CHARGE_C = 1.602176634e-19;
const VACUUM_F_M = 8.8541878128e-12;
const UNIT_KG = 1.6605390666e-27;
const AVOGADRO = 6.02214076e23;
const DEBYE_C_M = 3.33564e-30;
const KELVIN = 273.15;

export const OXYGEN_U = 15.9949;
export const CARBON_U = { co2: 12, c13o2: 13.00335 } as const;
const IN_STEP_CM = 1333;
const AGAINST_CM = 2349;
const BEND_CM = 667;
const PAIR_CM = { n2: 2330, o2: 1556 } as const;
const BEND_KM_MOL = 54.2;
const AGAINST_KM_MOL = 665;

export const MOLECULES = ["co2", "c13o2", "n2", "o2"] as const;
export type Molecule = (typeof MOLECULES)[number];
export const WAVELENGTH_UM = [3, 30] as const;
export const CELSIUS = [-50, 300] as const;
export const WIDTH_CM = 40;
const SWING_PM = 20;
const CURVE_STEPS = 60;
const GLOW_TOP = 4.779841;

/** `ω = 2πcν̃`. */
const omega = (perCm: number) => 2 * Math.PI * LIGHT_M_S * 100 * perCm;
const DAMPING = omega(WIDTH_CM);

/** The engine's `Light`: the molecule, the light's wavelength, µm, and the ground's temperature, °C. */
export interface Light {
  molecule: Molecule;
  wavelength_um: number;
  celsius: number;
}

export type ModeKey = "bend" | "in_step" | "against" | "pair";

export interface Mode {
  key: ModeKey;
  wavenumber_cm: number;
  wavelength_um: number;
  charge_e: number;
  strength_cm: number;
}

/** The engine's `Swing`: how far the molecule is out of shape, pm, and its charge's shift, debye. */
export interface Swing {
  across: number;
  along: number;
  bond: number;
  charge_across: number;
  charge_along: number;
}

/** The engine's `LightFigures`; `null` where the molecule has no such thing. */
export interface LightFigures {
  wavenumber_cm: number;
  terahertz: number;
  note: ModeKey | null;
  catch: number;
  glow: number;
  modes: Mode[];
  bend_share: number | null;
  wait_s: number | null;
  gives_back_s: number | null;
  curve: [number, number][];
}

function within(value: number, [low, high]: readonly [number, number], says: string): void {
  if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(says);
}

/** The engine's bounds, which its `Light` checks as it is made. */
function checkLight(light: Light): void {
  if (!MOLECULES.includes(light.molecule)) throw new Error("the molecule is co2, c13o2, n2 or o2");
  within(light.wavelength_um, WAVELENGTH_UM, "the light's wavelength is 3 to 30 micrometres");
  within(light.celsius, CELSIUS, "the ground has -50 to 300 degrees");
}

/** `1 + 2m_O/m_C`. */
const lever = (carbonU: number) => 1 + (2 * OXYGEN_U) / carbonU;
/** `M = 2m_O/(1 + 2m_O/m_C)`. */
const massKg = (carbonU: number) => (2 * OXYGEN_U * UNIT_KG) / lever(carbonU);

/** The springs that give ordinary carbon dioxide its three measured notes, N/m. */
function springs() {
  const oxygen = OXYGEN_U * UNIT_KG;
  const total = oxygen * omega(IN_STEP_CM) ** 2;
  const difference = (oxygen * omega(AGAINST_CM) ** 2) / lever(CARBON_U.co2);
  return {
    bond: (total + difference) / 2,
    between: (total - difference) / 2,
    bend: (oxygen * omega(BEND_CM) ** 2) / (2 * lever(CARBON_U.co2)),
  };
}

/** `q = √(12ε₀c²·M·S/g)/2`, elementary charges. */
function chargeE(kmMol: number, directions: number): number {
  const strengthM = (kmMol * 1000) / AVOGADRO / directions;
  return Math.sqrt(12 * VACUUM_F_M * LIGHT_M_S ** 2 * massKg(CARBON_U.co2) * strengthM) / 2 / CHARGE_C;
}

/** `S = g·(2q)²/(M·12ε₀c²)`, cm a molecule. */
function strengthCm(charge: number, directions: number, carbonU: number): number {
  const moved = (2 * charge * CHARGE_C) ** 2 / massKg(carbonU);
  return (100 * directions * moved) / (12 * VACUUM_F_M * LIGHT_M_S ** 2);
}

const SPRINGS = springs();
const BEND_E = chargeE(BEND_KM_MOL, 2);
const AGAINST_E = chargeE(AGAINST_KM_MOL, 1);
/** The bend's strength in ordinary carbon dioxide, which every catch is compared with. */
const FULL_CM = strengthCm(BEND_E, 2, CARBON_U.co2);

function mode(key: ModeKey, wavenumber: number, charge = 0, directions = 1, carbonU = 12): Mode {
  return {
    key,
    wavenumber_cm: wavenumber,
    wavelength_um: 1e4 / wavenumber,
    charge_e: charge,
    strength_cm: strengthCm(charge, directions, carbonU),
  };
}

function modesOf(molecule: Molecule): Mode[] {
  if (molecule === "n2" || molecule === "o2") return [mode("pair", PAIR_CM[molecule])];
  const carbon = CARBON_U[molecule];
  const oxygen = OXYGEN_U * UNIT_KG;
  const perCm = (squared: number) => Math.sqrt(squared / oxygen) / omega(1);
  const { bond, between, bend } = SPRINGS;
  return [
    mode("bend", perCm(2 * bend * lever(carbon)), BEND_E, 2, carbon),
    mode("in_step", perCm(bond + between), 0, 1, carbon),
    mode("against", perCm((bond - between) * lever(carbon)), AGAINST_E, 1, carbon),
  ];
}

const MODES: Record<Molecule, Mode[]> = {
  co2: modesOf("co2"),
  c13o2: modesOf("c13o2"),
  n2: modesOf("n2"),
  o2: modesOf("o2"),
};

/** `ω²γ²/((ω₀² − ω²)² + ω²γ²)`: how much a swing takes up, one on its note. */
function catchOf(own: Mode, wavenumber: number): number {
  const wide = (wavenumber * WIDTH_CM) ** 2;
  return wide / ((own.wavenumber_cm ** 2 - wavenumber ** 2) ** 2 + wide);
}

/** `hcν̃/kT`. */
const xOf = (wavenumber: number, celsius: number) =>
  (PLANCK_J_S * LIGHT_M_S * 100 * wavenumber) / (BOLTZMANN_J_K * (celsius + KELVIN));

/** What a glowing ground sends out round a wavelength, over an equal stretch of the logarithmic axis, one at its most. */
export function glow(wavelengthUm: number, celsius: number): number {
  const x = xOf(1e4 / wavelengthUm, celsius);
  return x ** 4 / Math.expm1(x) / GLOW_TOP;
}

/** `P = 2π·S·B`: what one swing takes from a glowing ground that fills the lower half of the view, W. */
function heatW(own: Mode, celsius: number): number {
  const perM = 100 * own.wavenumber_cm;
  const radiance = (2 * PLANCK_J_S * LIGHT_M_S ** 2 * perM ** 3) / Math.expm1(xOf(own.wavenumber_cm, celsius));
  return ((2 * Math.PI * own.strength_cm) / 100) * radiance;
}

/** The push of the light's field on a swing, pm/s². */
function drive(own: Mode, carbonU: number): number {
  const bend = SWING_PM * DAMPING * omega(BEND_CM);
  return (bend * (own.charge_e / BEND_E) * massKg(CARBON_U.co2)) / massKg(carbonU);
}

/** `x'' + γx' + ω₀²x = a·cos ωt` from rest at `pulled`: the steady swing and the fading one. */
function oscillate(own: Mode, lightCm: number, seconds: number, push: number, pulled: number): number {
  const [free0, light] = [omega(own.wavenumber_cm), omega(lightCm)];
  const size = push / ((free0 ** 2 - light ** 2) ** 2 + (DAMPING * light) ** 2);
  const withField = size * (free0 ** 2 - light ** 2);
  const behind = size * DAMPING * light;
  const free = Math.sqrt(free0 ** 2 - DAMPING ** 2 / 4);
  const a = pulled - withField;
  const b = ((DAMPING / 2) * a - behind * light) / free;
  const steady = withField * Math.cos(light * seconds) + behind * Math.sin(light * seconds);
  return steady + Math.exp((-DAMPING * seconds) / 2) * (a * Math.cos(free * seconds) + b * Math.sin(free * seconds));
}

/** The molecule `femtoseconds` after the light began, or after a knock that pulled out the swing nearest to the light's note. */
export function swing(light: Light, femtoseconds: number, knocked: boolean): Swing {
  checkLight(light);
  if (!(Number.isFinite(femtoseconds) && femtoseconds >= 0)) throw new Error("the time is naught or more");
  const wavenumber = 1e4 / light.wavelength_um;
  const own = MODES[light.molecule];
  const off = own.map((one) => Math.abs(one.wavenumber_cm - wavenumber));
  // Midway between two notes, as at 10 µm, the slower one, however the last digits fall.
  const nearest = own[off.findIndex((far) => far <= Math.min(...off) + 1e-6)].key;
  const out: Partial<Record<ModeKey, number>> = {};
  for (const one of own) {
    const push = light.molecule === "n2" || light.molecule === "o2" ? 0 : drive(one, CARBON_U[light.molecule]);
    const pulled = knocked && one.key === nearest ? SWING_PM : 0;
    out[one.key] = oscillate(one, wavenumber, femtoseconds * 1e-15, push, pulled);
  }
  const debye = (key: ModeKey) =>
    (2 * (own.find((one) => one.key === key)?.charge_e ?? 0) * CHARGE_C * 1e-12) / DEBYE_C_M;
  const across = out.bend ?? 0;
  const along = out.against ?? 0;
  return {
    across,
    along,
    bond: out.in_step ?? out.pair ?? 0,
    charge_across: debye("bend") * across,
    charge_along: debye("against") * along,
  };
}

/** The page's numbers. */
export function figures(light: Light): LightFigures {
  checkLight(light);
  const own = MODES[light.molecule];
  const wavenumber = 1e4 / light.wavelength_um;
  const heat = own.map((one) => heatW(one, light.celsius));
  const taken = heat.reduce((sum, w) => sum + w, 0);
  const portions = own.reduce((sum, one, i) => sum + heat[i] / (PLANCK_J_S * LIGHT_M_S * 100 * one.wavenumber_cm), 0);
  const bend = own.find((one) => one.key === "bend");
  const [low, high] = WAVELENGTH_UM;
  return {
    wavenumber_cm: wavenumber,
    terahertz: (LIGHT_M_S * 100 * wavenumber) / 1e12,
    note: own.find((one) => Math.abs(one.wavenumber_cm - wavenumber) <= WIDTH_CM / 2)?.key ?? null,
    catch: own.reduce((sum, one) => sum + (one.strength_cm / FULL_CM) * catchOf(one, wavenumber), 0),
    glow: glow(light.wavelength_um, light.celsius),
    modes: own,
    bend_share: taken > 0 ? heat[0] / taken : null,
    wait_s: portions > 0 ? 1 / portions : null,
    gives_back_s: bend ? 4 * Math.PI * LIGHT_M_S * 100 * bend.wavenumber_cm ** 2 * bend.strength_cm : null,
    curve: Array.from({ length: CURVE_STEPS + 1 }, (_, i) => {
      const um = low * (high / low) ** (i / CURVE_STEPS);
      return [um, glow(um, light.celsius)];
    }),
  };
}
