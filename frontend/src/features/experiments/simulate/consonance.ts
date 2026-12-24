/**
 * Two tones whose partials grate or meet, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/consonance_beats.py` — how rough two pure
 * tones are together, two notes with all their partials, the curve over the
 * interval with its roughest place and its dips — held to it by `simulate.test.ts`.
 *
 * Why here: the curve and the marks follow the reader's finger. A change to the
 * model is made in Python first. `strengths` and `coincide` alone have no twin
 * there: the first gives the partials their height on the page and their part in the
 * sound, the second asks whether an interval stands on a dip.
 */

export const RISE = 3.51;
export const FALL = 5.75;
export const D_STAR = 0.24;
export const S1 = 0.0207;
export const S2 = 18.96;
export const WEAKER = 0.88;
export const STRETCH = 2.1;
export const TONES = {
  pure: [1],
  harmonic: [1, 2, 3, 4, 5, 6],
  stretched: [1, 2, 3, 4, 5, 6].map((n) => STRETCH ** Math.log2(n)),
  bar: [1, 2.758, 5.406, 8.936],
} as const satisfies Record<string, readonly number[]>;
export const CENTS = [0, 1350] as const;
export const LOWER_HZ = [110, 440] as const;
export const STEP_CENTS = 5;
export const THIRDS = 60;
export const DECIMALS = 3;
export const MEET_CENTS = 0.01;

export type Tone = keyof typeof TONES;
export const TONE_NAMES = ["pure", "harmonic", "stretched", "bar"] as const satisfies readonly Tone[];

/** The engine's `Setup`: the kind of tone, the interval in cents, the lower note in Hz. */
export interface Setup {
  tone: Tone;
  cents: number;
  lower_hz: number;
}

/** The engine's `Dip`: 0 and 0 where no partials meet. */
export interface Dip {
  cents: number;
  share: number;
  lower: number;
  upper: number;
}

/** The engine's `Curve`. */
export interface Curve {
  values: number[];
  worst_cents: number;
  worst_hz: number;
  worst: number;
  dips: Dip[];
}

/** The engine's `Figures`. */
export interface ConsonanceFigures {
  ratio: number;
  upper_hz: number;
  share: number;
  across: number[][];
  pair_lower: number;
  pair_upper: number;
  pair_hz: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!TONE_NAMES.includes(s.tone)) throw new Error(`the tone is one of ${TONE_NAMES.join(", ")}`);
  if (!(s.cents >= CENTS[0] && s.cents <= CENTS[1])) throw new Error("the interval is 0 to 1350 cents");
  if (!(s.lower_hz >= LOWER_HZ[0] && s.lower_hz <= LOWER_HZ[1])) throw new Error("the lower tone is 110 to 440 Hz");
}

export function grating(lowHz: number, highHz: number): number {
  const lower = Math.min(lowHz, highHz);
  const x = (D_STAR / (S1 * lower + S2)) * Math.abs(highHz - lowHz);
  return Math.exp(-RISE * x) - Math.exp(-FALL * x);
}

const total = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0);

function acrossOf(tone: Tone, cents: number, lowerHz: number): number[][] {
  const up = 2 ** (cents / 1200);
  const parts: readonly number[] = TONES[tone];
  return parts.map((low, i) =>
    parts.map((high, j) => WEAKER ** Math.max(i, j) * grating(low * lowerHz, high * up * lowerHz)),
  );
}

function own(tone: Tone, noteHz: number): number {
  const parts: readonly number[] = TONES[tone];
  let sum = 0;
  for (let j = 0; j < parts.length; j++) {
    for (let i = 0; i < j; i++) sum += WEAKER ** j * grating(parts[i] * noteHz, parts[j] * noteHz);
  }
  return sum;
}

export function roughness(tone: Tone, cents: number, lowerHz: number): number {
  const upperHz = lowerHz * 2 ** (cents / 1200);
  return own(tone, lowerHz) + own(tone, upperHz) + total(acrossOf(tone, cents, lowerHz).map(total));
}

/** The lowest (`sign` 1) or highest (−1) place within a step of `middle`, in cents. */
function closeIn(tone: Tone, lowerHz: number, middle: number, sign: 1 | -1): number {
  let low = middle - STEP_CENTS;
  let high = middle + STEP_CENTS;
  for (let k = 0; k < THIRDS; k++) {
    const a = low + (high - low) / 3;
    const b = high - (high - low) / 3;
    if (sign * roughness(tone, a, lowerHz) < sign * roughness(tone, b, lowerHz)) high = b;
    else low = a;
  }
  return (low + high) / 2;
}

const rounded = (value: number) => Math.round(value * 10 ** DECIMALS) / 10 ** DECIMALS;

function meeting(tone: Tone, cents: number): { lower: number; upper: number } {
  const parts: readonly number[] = TONES[tone];
  for (const [i, low] of parts.entries()) {
    const j = parts.findIndex((high) => Math.abs(1200 * Math.log2(low / high) - cents) < MEET_CENTS);
    if (j >= 0) return { lower: i + 1, upper: j + 1 };
  }
  return { lower: 0, upper: 0 };
}

export function curve(tone: Tone, lowerHz: number): Curve {
  checkSetup({ tone, cents: 0, lower_hz: lowerHz });
  const places = Array.from({ length: CENTS[1] / STEP_CENTS + 1 }, (_, i) => i * STEP_CENTS);
  const values = places.map((cents) => roughness(tone, cents, lowerHz));
  const worstCents = rounded(closeIn(tone, lowerHz, places[values.indexOf(Math.max(...values))], -1));
  const worst = roughness(tone, worstCents, lowerHz);
  const dips: Dip[] = [];
  for (let i = 1; i < values.length - 1; i++) {
    if (values[i - 1] > values[i] && values[i] <= values[i + 1]) {
      const found = closeIn(tone, lowerHz, places[i], 1);
      const met = meeting(tone, found);
      const cents = met.lower ? found : rounded(found);
      dips.push({ cents, share: roughness(tone, cents, lowerHz) / worst, ...met });
    }
  }
  return { values, worst_cents: worstCents, worst_hz: lowerHz * (2 ** (worstCents / 1200) - 1), worst, dips };
}

export function figures(s: Setup, c: Curve): ConsonanceFigures {
  checkSetup(s);
  const ratio = 2 ** (s.cents / 1200);
  const across = acrossOf(s.tone, s.cents, s.lower_hz).map((row) => row.map((value) => value / c.worst));
  const parts: readonly number[] = TONES[s.tone];
  const pair = { most: 0, lower: 0, upper: 0 };
  across.forEach((row, i) =>
    row.forEach((value, j) => {
      if (value > pair.most) Object.assign(pair, { most: value, lower: i + 1, upper: j + 1 });
    }),
  );
  return {
    ratio,
    upper_hz: s.lower_hz * ratio,
    share: roughness(s.tone, s.cents, s.lower_hz) / c.worst,
    across,
    pair_lower: pair.lower,
    pair_upper: pair.upper,
    pair_hz: pair.lower ? s.lower_hz * Math.abs(parts[pair.upper - 1] * ratio - parts[pair.lower - 1]) : 0,
  };
}

/** How strong each partial is, the first one 1. */
export const strengths = (tone: Tone): number[] => TONES[tone].map((_, i) => WEAKER ** i);

/** The dip where partials meet, if the interval stands on one: within a cent, too little to hear apart. */
export const coincide = (dips: readonly Dip[], cents: number): Dip | null =>
  dips.find((dip) => dip.lower > 0 && Math.abs(dip.cents - cents) < 1) ?? null;
