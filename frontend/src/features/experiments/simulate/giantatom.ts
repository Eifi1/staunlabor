/**
 * An atom as thick as a hair, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/rydberg_giant.py` — the
 * atom's width by its electron's level, the wave of a fall, the field that tears it, and the electron's well — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the electron climbs level by level, and drawing and figures follow in every frame. Closed forms, no time loop; how fast it
 * climbs is the page's choice. Not ported: the exhibit's start, which the page takes from the defaults. A change to the model is made in
 * Python first.
 */

const BOHR_M = 5.29177210544e-11;
const RYDBERG_EV = 13.60569312299;
const RYDBERG_HZ = 3.28984196025e15;
const ELECTRON_PROTON = 5.446170214889e-4;
const FIELD_UNIT_V_M = 5.14220675112e11;
const LIGHT_M_S = 299792458;

export const MOST_LEVEL = 1700;
export const MOST_JUMP = 4;
const STRONGEST_V_M = 1e6;

/** What stands beside the atom, m across, smallest first. */
export const THINGS_M = {
  buckyball: 1e-9,
  dna: 2e-9,
  polio: 30e-9,
  corona: 100e-9,
  coli: 2e-6,
  blood: 7.5e-6,
  hair: 75e-6,
} as const;

export type Thing = keyof typeof THINGS_M;
const THINGS = Object.keys(THINGS_M) as Thing[];

/** The engine's `Setup`: the electron's level, how many levels it falls to get there, the electric field outside, V/m. */
export interface Setup {
  level: number;
  jump: number;
  field_v_m: number;
}

/** The engine's `Figures`. */
export interface GiantFigures {
  diameter_m: number;
  times: number;
  binding_ev: number;
  frequency_hz: number;
  wavelength_m: number;
  orbit_s: number;
  tear_v_m: number;
  largest: number;
  largest_m: number;
  torn: boolean;
  thing: Thing;
  times_thing: number;
}

const wholeUpTo = (value: number, most: number) => Number.isInteger(value) && value >= 1 && value <= most;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!wholeUpTo(setup.level, MOST_LEVEL)) throw new Error(`level must be a whole number, 1 to ${MOST_LEVEL}`);
  if (!wholeUpTo(setup.jump, MOST_JUMP)) throw new Error(`jump must be a whole number, 1 to ${MOST_JUMP}`);
  if (!(setup.field_v_m >= 0 && setup.field_v_m <= STRONGEST_V_M)) {
    throw new Error(`field_v_m must be 0 to ${STRONGEST_V_M}`);
  }
}

/** `2·a₀·n²`. */
export function diameterM(level: number): number {
  return 2 * BOHR_M * level * level;
}

/** Up to which level an atom holds in this field: `(F₀/16F)^(1/4)`, not rounded. */
export function reach(fieldVM: number): number {
  if (!(fieldVM > 0)) throw new Error("a field must be more than naught");
  return Math.sqrt(Math.sqrt(FIELD_UNIT_V_M / (16 * fieldVM)));
}

/** The electron's potential energy `radii` orbit radii from the core, against the field if negative; the electron itself lies at −1. */
export function well(setup: Setup, radii: number): number {
  checkSetup(setup);
  if (radii === 0) throw new Error("the core itself has no place in the well");
  const tilt = (setup.field_v_m * setup.level ** 4) / FIELD_UNIT_V_M;
  return -2 / Math.abs(radii) + 2 * tilt * radii;
}

/** The page's numbers for `setup`. */
export function figures(setup: Setup): GiantFigures {
  checkSetup(setup);
  const n = setup.level;
  const upper = n + setup.jump;
  // Written as one fraction: far up, the difference of the two shares would lose digits.
  const share = (setup.jump * (n + upper)) / (n * upper) ** 2;
  const frequency = (RYDBERG_HZ / (1 + ELECTRON_PROTON)) * share;
  const width = diameterM(n);
  const largest = setup.field_v_m > 0 ? Math.min(MOST_LEVEL, Math.floor(reach(setup.field_v_m))) : MOST_LEVEL;
  const apart = (name: Thing) => Math.abs(Math.log(width / THINGS_M[name]));
  const thing = THINGS.reduce((nearest, name) => (apart(name) < apart(nearest) ? name : nearest));
  return {
    diameter_m: width,
    times: n * n,
    binding_ev: RYDBERG_EV / n ** 2,
    frequency_hz: frequency,
    wavelength_m: LIGHT_M_S / frequency,
    orbit_s: n ** 3 / (2 * RYDBERG_HZ),
    tear_v_m: FIELD_UNIT_V_M / (16 * n ** 4),
    largest,
    largest_m: diameterM(largest),
    torn: n > largest,
    thing,
    times_thing: width / THINGS_M[thing],
  };
}
