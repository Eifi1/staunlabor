/**
 * The church bell's partials and its strike note, ported from
 * `backend/staunlabor/domain/experiments/bell_partials.py` and held to it by
 * `engine-cases.json` (`simulate.test.ts`). The engine's docstring says what is
 * modelled, from which measurements, and what is left out.
 */

export const PARTIALS = [
  "hum",
  "prime",
  "tierce",
  "quint",
  "nominal",
  "superquint",
  "octave",
  "i7",
  "i8",
  "i9",
  "i10",
  "i11",
] as const;
export const NOMINAL = 4;
export const PRIME = 1;

export type BellKey = "ipswich" | "berlin" | "freiburg";
/** The measured partials, Hz (Hibbert 2008); Freiburg's table names no quint. */
export const BELLS: Record<BellKey, readonly (number | null)[]> = {
  ipswich: [201.9, 323.7, 424.2, 562.8, 723.4, 1091.4, 1507.3, 1959.3, 2443.2, 2948.3, 3467.6, 4000.8],
  berlin: [81.3, 163.9, 198.9, 248.7, 335.5, 504.6, 699.1, 914.5, 1144.1, 1389.9, 1641.6, 1897.0],
  freiburg: [135.4, 267.4, 346.4, null, 365.8, 615.8, 912.0, 1231.6, 1582.4, 1961.8, 2356.0, 2758.0],
};
/** How strong each is at the stroke, the mean of 15 bells. */
export const STRENGTHS = [2.79, 5.09, 8.35, 1.0, 10.6, 8.79, 7.1, 4.94, 4.03, 3.3, 2.05, 1.52] as const;
/** In this time a partial falls to `FADE`: the hum, and every other one. */
export const FADE = 0.6;
export const HUM_FADE_S = 1.0;
export const FADE_S = 0.2;
/** How far each interval of a row may be off 2 : 3 : 4, cents; chosen for this page. */
export const ALLOWED_CENTS = 75.0;
/** Where a row's lowest partial has to lie to win, Hz. */
export const REGION_HZ = [500.0, 1600.0] as const;
export const SHIFTS = [-12.0, 24.0] as const;
export const LONGEST_S = 10.0;

export interface Setup {
  bell: BellKey;
  /** The whole bell higher or lower, semitones. */
  shift: number;
  /** Whether only the three partials that make the strike note sound. */
  only_three: boolean;
  /** The time since the stroke, s. */
  time_s: number;
}

export interface BellFigures {
  partials_hz: (number | null)[];
  /** dB under the nominal at the stroke; null where silent. */
  levels_db: (number | null)[];
  kind: "one" | "two" | "partial";
  heard_hz: number;
  other_hz: number | null;
  /** The three partials that make the strike note; empty where a partial is heard. */
  makers: number[];
  nearest: number;
  nearest_cents: number;
  half_nominal_hz: number;
  loudest: number;
}

function check(setup: Setup): void {
  if (!(setup.bell in BELLS)) throw new Error(`the bell is one of ${Object.keys(BELLS).join(", ")}`);
  if (!(setup.shift >= SHIFTS[0] && setup.shift <= SHIFTS[1]))
    throw new Error("a bell is shifted by -12 to 24 semitones");
  if (!(setup.time_s >= 0 && setup.time_s <= LONGEST_S)) throw new Error("the time is 0 to 10 s after the stroke");
}

/** `1200·log₂(f₂/f₁)`: the interval between two frequencies, a semitone being 100. */
function cents(low: number, high: number): number {
  return 1200 * Math.log2(high / low);
}

function partialsHz(setup: Setup): (number | null)[] {
  const factor = 2 ** (setup.shift / 12);
  return BELLS[setup.bell].map((hz) => (hz === null ? null : hz * factor));
}

/** The rows of three rim partials that stand nearly as 2 : 3 : 4. */
export function series(bell: BellKey): number[][] {
  const rim = BELLS[bell].flatMap((hz, i) => (i >= NOMINAL && hz !== null ? [{ i, hz }] : []));
  const fits = (low: number, high: number, ratio: number) =>
    Math.abs(cents(low, high) - cents(2, ratio)) <= ALLOWED_CENTS;
  return rim.flatMap((low, a) =>
    rim.slice(a + 1).flatMap((mid, b) =>
      rim
        .slice(a + b + 2)
        .filter((high) => fits(low.hz, mid.hz, 3) && fits(low.hz, high.hz, 4))
        .map((high) => [low.i, mid.i, high.i]),
    ),
  );
}

/** A partial's level at a moment, 0 dB being the nominal at the stroke. */
function levelDb(index: number, timeS: number): number {
  const fadeS = index === 0 ? HUM_FADE_S : FADE_S;
  return 20 * Math.log10(STRENGTHS[index] / STRENGTHS[NOMINAL]) + (20 * Math.log10(FADE) * timeS) / fadeS;
}

/** When the hum is as strong as the strongest other partial; louder from then on. */
export function humLoudestS(): number {
  const lead = Math.log(STRENGTHS[NOMINAL] / STRENGTHS[0]);
  return lead / (Math.log(1 / FADE) * (1 / FADE_S - 1 / HUM_FADE_S));
}

/** The row that makes the strike note, empty if there is none, and a deep bell's second note. */
function heardRow(setup: Setup, hz: (number | null)[]): { makers: number[]; other: number | null } {
  const [low, high] = REGION_HZ;
  const rows = series(setup.bell).map((row) => ({ row, base: hz[row[0]] ?? 0 }));
  const inside = rows.filter(({ base }) => base >= low && base <= high);
  const under = rows.filter(({ base }) => base < low);
  // The lowest row in the region; if all lie under it, the one that comes nearest.
  const winner = inside[0] ?? under.at(-1);
  if (!winner) return { makers: [], other: null };
  const second = under.filter((row) => row !== winner).at(-1);
  return { makers: winner.row, other: second && !setup.only_three ? second.base / 2 : null };
}

/** What sounds and what is heard, for one bell at one moment. */
export function figures(setup: Setup): BellFigures {
  check(setup);
  const hz = partialsHz(setup);
  const { makers, other } = heardRow(setup, hz);
  const alone = setup.only_three && makers.length > 0;
  const sounding = hz.flatMap((f, i) => (f !== null && (!alone || makers.includes(i)) ? [i] : []));
  const heard = makers.length > 0 ? (hz[makers[0]] ?? 0) / 2 : (hz[PRIME] ?? 0);
  const away = (i: number) => cents(heard, hz[i] ?? 0);
  const least = (value: (i: number) => number) => sounding.reduce((best, i) => (value(i) < value(best) ? i : best));
  const nearest = least((i) => Math.abs(away(i)));
  return {
    partials_hz: hz,
    levels_db: hz.map((_, i) => (sounding.includes(i) ? levelDb(i, setup.time_s) : null)),
    kind: makers.length === 0 ? "partial" : other === null ? "one" : "two",
    heard_hz: heard,
    other_hz: other,
    makers,
    nearest,
    nearest_cents: away(nearest),
    half_nominal_hz: (hz[NOMINAL] ?? 0) / 2,
    loudest: least((i) => -levelDb(i, setup.time_s)),
  };
}
