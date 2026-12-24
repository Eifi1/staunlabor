/**
 * Light gives the element away, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hydrogen_lines.py`: hydrogen's steps
 * and jumps, their waves in vacuum and in air, the lamps' measured lines, the
 * sun's dark ones, the riddle lamps, and the comparison of a light with the
 * elements the reader claims to be in it. Held to the engine by
 * `simulate.test.ts`.
 *
 * Why here: every choice and every slider redraws the lines and counts them
 * anew. Closed forms and short tables, no time loop. A change to the model is
 * made in Python first.
 */

export const R_INFINITY = 10_973_731.568157;
export const ELECTRON_PROTON = 5.446170214889e-4;
export const HC_EV_NM = 1239.841984;
export const VIOLET_NM = 400.0;
export const RED_NM = 700.0;
export const AIR_FROM_NM = 200.0;
export const AIR_TO_NM = 2000.0;
export const TOP_STEP = 20;
export const LOWEST_STEPS = 4;
export const FINEST_NM = 0.05;
export const COARSEST_NM = 3.0;

export type Element = "hydrogen" | "helium" | "neon" | "sodium" | "mercury";
export type Light = "hydrogen" | "riddle" | "sun";
/** A line: its wavelength in air, nm, and its strength within its element. */
export type Line = readonly [number, number];

/** The lamps: each neutral atom's strong lines (NIST Atomic Spectra Database), by the engine's rule. */
export const LAMPS: Record<Element, readonly Line[]> = {
  hydrogen: [
    [410.1734, 70_000],
    [434.0472, 90_000],
    [486.135, 180_000],
    [656.279, 500_000],
  ],
  helium: [
    [402.61914, 50],
    [447.14802, 200],
    [501.56783, 100],
    [587.5621, 500],
    [667.8151, 100],
  ],
  neon: [
    [453.77545, 10_000],
    [470.43949, 15_000],
    [470.88594, 12_000],
    [471.0065, 10_000],
    [471.20633, 15_000],
    [471.5344, 15_000],
    [478.89258, 10_000],
    [482.7338, 10_000],
    [488.4917, 10_000],
    [495.70335, 10_000],
    [534.10938, 10_000],
    [540.05616, 20_000],
    [585.24878, 20_000],
    [588.1895, 10_000],
    [602.99968, 10_000],
    [607.43376, 10_000],
    [614.30627, 10_000],
    [616.35937, 10_000],
    [621.72812, 10_000],
    [626.64952, 10_000],
    [633.44276, 10_000],
    [638.29914, 10_000],
    [640.2248, 20_000],
    [650.65277, 15_000],
    [659.89528, 10_000],
    [692.94672, 100_000],
  ],
  sodium: [
    [588.995095, 80_000],
    [589.592424, 40_000],
  ],
  mercury: [
    [404.6565, 12_000],
    [407.7837, 1_000],
    [435.8335, 12_000],
    [546.075, 6_000],
    [576.961, 1_000],
    [579.067, 900],
    [690.746, 1_000],
  ],
};
export const ELEMENTS = Object.keys(LAMPS) as readonly Element[];

/** The sun's dark lines: the wavelength in air, nm, and what makes it. */
export const SUN: readonly (readonly [number, string])[] = [
  [410.175, "hydrogen"],
  [430.774, "calcium"],
  [430.79, "iron"],
  [434.047, "hydrogen"],
  [438.355, "iron"],
  [466.814, "iron"],
  [486.134, "hydrogen"],
  [495.761, "iron"],
  [516.733, "magnesium"],
  [516.891, "iron"],
  [517.27, "magnesium"],
  [518.362, "magnesium"],
  [527.039, "iron"],
  [588.995, "sodium"],
  [589.592, "sodium"],
  [627.661, "oxygen"],
  [656.281, "hydrogen"],
  [686.719, "oxygen"],
];

/** The riddle lamps: what is mixed in each. */
export const RIDDLES: readonly (readonly Element[])[] = [
  ["hydrogen", "helium"],
  ["neon", "mercury"],
  ["hydrogen", "sodium", "mercury"],
  ["helium", "sodium"],
  ["hydrogen", "neon"],
  ["helium", "neon", "sodium"],
  ["hydrogen", "helium", "mercury"],
  ["neon", "sodium"],
];

export const LIGHTS: readonly Light[] = ["hydrogen", "riddle", "sun"];
const SERIES = ["lyman", "balmer", "paschen", "brackett"] as const;

/** The engine's `Look`. */
export interface Look {
  light: Light;
  riddle: number;
  sharp_nm: number;
  upper: number;
  lower: number;
}

/** The engine's `LinesFigures`. */
export interface LinesFigures {
  lines: number;
  explained: number;
  there: Record<Element, number>;
  found: Element[];
  fits: boolean;
  lower_ev: number;
  photon_ev: number;
  vacuum_nm: number;
  shown_nm: number;
  in_air: boolean;
  band: "ultraviolet" | "visible" | "infrared";
  series: (typeof SERIES)[number];
  limit_nm: number;
}

function jumpOk(upper: number, lower: number): void {
  if (!(Number.isInteger(lower) && lower >= 1 && lower <= LOWEST_STEPS)) {
    throw new Error(`a jump ends on the steps 1 to ${LOWEST_STEPS}`);
  }
  if (!(Number.isInteger(upper) && upper > lower && upper <= TOP_STEP)) {
    throw new Error(`a jump starts above the step it ends on, at most from ${TOP_STEP}`);
  }
}

/** The engine's `Look.__post_init__`: the same bounds, the same refusals. */
function checkLook(look: Look): void {
  if (!LIGHTS.includes(look.light)) throw new Error(`the light is one of ${LIGHTS.join(", ")}`);
  if (!RIDDLES[look.riddle]) throw new Error(`there are ${RIDDLES.length} riddle lamps, from 0 on`);
  if (!(look.sharp_nm >= FINEST_NM && look.sharp_nm <= COARSEST_NM)) {
    throw new Error(`the spectroscope tells ${FINEST_NM} to ${COARSEST_NM} nm apart`);
  }
  jumpOk(look.upper, look.lower);
}

function rydbergH(): number {
  return R_INFINITY / (1 + ELECTRON_PROTON);
}

export function levelEv(step: number): number {
  return (-HC_EV_NM * 1e-9 * rydbergH()) / step ** 2;
}

function vacuumNm(upper: number, lower: number): number {
  return 1e9 / (rydbergH() * (1 / lower ** 2 - 1 / upper ** 2));
}

function airIndex(nm: number): number {
  const s2 = (1e3 / nm) ** 2;
  return 1 + 8.06051e-5 + 2.48099e-2 / (132.274 - s2) + 1.74557e-4 / (39.32957 - s2);
}

function shownNm(nm: number): [number, boolean] {
  if (nm > AIR_FROM_NM && nm < AIR_TO_NM) return [nm / airIndex(nm), true];
  return [nm, false];
}

/** The energy of light of the wavelength `nm`, measured in air or in vacuum, eV. */
export function photonEv(nm: number, inAir: boolean): number {
  return HC_EV_NM / (inAir ? nm * airIndex(nm) : nm);
}

function limitNm(lower: number): number {
  return (1e9 * lower ** 2) / rydbergH();
}

function band(nm: number): LinesFigures["band"] {
  return nm < VIOLET_NM ? "ultraviolet" : nm > RED_NM ? "infrared" : "visible";
}

/** An element's lines, each with its strength as a share of the strongest. */
export function relative(element: Element): Line[] {
  const top = Math.max(...LAMPS[element].map(([, strength]) => strength));
  return LAMPS[element].map(([nm, strength]) => [nm, strength / top]);
}

/** The lines of the light looked at, from violet to red; the sun's strengths are all 1. */
export function lightLines(look: Look): Line[] {
  if (look.light === "sun") return SUN.map(([nm]) => [nm, 1]);
  const mixed = look.light === "riddle" ? RIDDLES[look.riddle] : (["hydrogen"] as const);
  return mixed.flatMap(relative).sort((a, b) => a[0] - b[0]);
}

/** Whether one of `others` is nearer to `nm` than the spectroscope tells apart. */
export function near(nm: number, others: readonly Line[], sharpNm: number): boolean {
  return others.some(([other]) => Math.abs(nm - other) < sharpNm);
}

/** The lines as the spectroscope shows them: each group runs into one. */
function groups(lines: readonly Line[], sharpNm: number): Line[][] {
  const out: Line[][] = [];
  for (const line of lines) {
    const last = out.at(-1);
    if (last && line[0] - last[last.length - 1][0] < sharpNm) last.push(line);
    else out.push([line]);
  }
  return out;
}

export function figures(look: Look, claims: readonly Element[]): LinesFigures {
  checkLook(look);
  const light = lightLines(look);
  const claimed = ELEMENTS.filter((e) => claims.includes(e));
  const there = Object.fromEntries(
    ELEMENTS.map((e) => [e, LAMPS[e].filter(([nm]) => near(nm, light, look.sharp_nm)).length]),
  ) as Record<Element, number>;
  const found = claimed.filter((e) => there[e] === LAMPS[e].length);
  const claimedLines = claimed.flatMap((e) => LAMPS[e]);
  const seen = groups(light, look.sharp_nm);
  const explained = seen.filter((group) => group.every(([nm]) => near(nm, claimedLines, look.sharp_nm))).length;
  const wave = vacuumNm(look.upper, look.lower);
  const [shown, inAir] = shownNm(wave);
  return {
    lines: seen.length,
    explained,
    there,
    found,
    fits: explained === seen.length && found.length === claimed.length,
    lower_ev: levelEv(look.lower),
    photon_ev: photonEv(wave, false),
    vacuum_nm: wave,
    shown_nm: shown,
    in_air: inAir,
    band: band(shown),
    series: SERIES[look.lower - 1],
    limit_nm: shownNm(limitNm(look.lower))[0],
  };
}
