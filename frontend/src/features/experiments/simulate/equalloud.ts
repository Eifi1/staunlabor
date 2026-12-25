/**
 * Equally loud is not equally strong, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/equal_loudness.py` — ISO 226's contours at their 29
 * pitches, forwards and backwards, the A-weighting, and two tones before and after the knob is
 * turned — held to it by `simulate.test.ts`.
 *
 * Why here: the tones follow the finger. Closed forms, no time loop. A change to the model is
 * made in Python first.
 */

/** The 29 pitches, Hz. */
export const HZ: readonly number[] = [
  20, 25, 31.5, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150,
  4000, 5000, 6300, 8000, 10000, 12500,
];
const ALPHA: readonly number[] = [
  0.532, 0.506, 0.48, 0.455, 0.432, 0.409, 0.387, 0.367, 0.349, 0.33, 0.315, 0.301, 0.288, 0.276, 0.267, 0.259, 0.253,
  0.25, 0.246, 0.244, 0.243, 0.243, 0.243, 0.242, 0.242, 0.245, 0.254, 0.271, 0.301,
];
const TRANSFER_DB: readonly number[] = [
  -31.6, -27.2, -23, -19.1, -15.9, -13, -10.3, -8.1, -6.2, -4.5, -3.1, -2, -1.1, -0.4, 0, 0.3, 0.5, 0, -2.7, -4.1, -1,
  1.7, 2.5, 1.2, -2.1, -7.1, -11.2, -10.7, -3.1,
];
/** The faintest tone an average young ear hears, dB. */
export const THRESHOLD_DB: readonly number[] = [
  78.5, 68.7, 59.5, 51.1, 44, 37.5, 31.5, 26.5, 22.1, 17.9, 14.4, 11.4, 8.6, 6.2, 4.4, 3, 2.2, 2.4, 3.5, 1.7, -1.3,
  -4.2, -6, -5.4, -1.5, 6, 12.6, 13.9, 12.3,
];
/** The pitch every other is compared with, Hz. */
export const REFERENCE_HZ = 1000;
/** The loudness levels the page keeps to, phon. */
export const PHON: readonly [number, number] = [20, 80];
/** Where the first loudness may stand, phon. */
export const LOUD_PHON: readonly [number, number] = [40, 80];

/** The engine's `Heard`: with a loudness level, fainter than the contours reach, or not at all. */
type Heard = "heard" | "faint" | "silent";

/** The engine's `Knob`: 1000 Hz and `hz`, both `loud_phon` loud, then both turned down by `down_db`. */
export interface Knob {
  hz: number;
  loud_phon: number;
  down_db: number;
}

/** The engine's `EqualloudFigures`. */
export interface EqualloudFigures {
  quiet_phon: number;
  mixed_db: number;
  now_db: number;
  needed_db: number;
  missing_db: number;
  extra_db: number;
  power: number;
  phon: number;
  heard: Heard;
  weight_db: number;
}

/** The engine's `Knob.__post_init__`: the same bounds, the same refusals. */
function checkKnob(k: Knob): void {
  if (!HZ.includes(k.hz)) throw new Error("the pitch is one of the standard's 29, 20 Hz to 12.5 kHz");
  if (!(k.loud_phon >= LOUD_PHON[0] && k.loud_phon <= LOUD_PHON[1])) {
    throw new Error("the tones start at 40 to 80 phon");
  }
  if (!(k.down_db >= 0 && k.down_db <= k.loud_phon - PHON[0])) throw new Error("1000 Hz stays at 20 phon or more");
}

const grown = (alpha: number, thresholdDb: number, transferDb: number) =>
  (0.4 * 10 ** ((thresholdDb + transferDb) / 10 - 9)) ** alpha;

function levelDb(hz: number, phon: number): number {
  if (hz === REFERENCE_HZ) return phon;
  const i = HZ.indexOf(hz);
  const [alpha, transfer] = [ALPHA[i], TRANSFER_DB[i]];
  const a = 4.47e-3 * (10 ** (0.025 * phon) - 1.15) + grown(alpha, THRESHOLD_DB[i], transfer);
  return (10 / alpha) * Math.log10(a) - transfer + 94;
}

function phonOf(hz: number, db: number): number {
  if (hz === REFERENCE_HZ) return db;
  const i = HZ.indexOf(hz);
  const [alpha, transfer] = [ALPHA[i], TRANSFER_DB[i]];
  const a = 10 ** ((alpha * (db + transfer - 94)) / 10);
  return 40 * Math.log10((a - grown(alpha, THRESHOLD_DB[i], transfer)) / 4.47e-3 + 1.15);
}

function aResponse(hz: number): number {
  const f2 = hz * hz;
  const below = (f2 + 20.6 ** 2) * Math.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2);
  return (12194 ** 2 * f2 * f2) / below;
}

/** What the A-weighting adds to a level at `hz`, dB: naught at 1000 Hz, less than naught in the bass. */
export const aWeightDb = (hz: number) => 20 * Math.log10(aResponse(hz) / aResponse(REFERENCE_HZ));

export function figures(knob: Knob): EqualloudFigures {
  checkKnob(knob);
  const { hz, loud_phon, down_db } = knob;
  const quiet = loud_phon - down_db;
  const mixed = levelDb(hz, loud_phon);
  const [now, needed] = [mixed - down_db, levelDb(hz, quiet)];
  let heard: Heard = "heard";
  if (now < THRESHOLD_DB[HZ.indexOf(hz)]) heard = "silent";
  else if (now < levelDb(hz, PHON[0])) heard = "faint";
  return {
    quiet_phon: quiet,
    mixed_db: mixed,
    now_db: now,
    needed_db: needed,
    missing_db: needed - now,
    extra_db: needed - quiet,
    power: 10 ** ((needed - quiet) / 10),
    phon: heard === "silent" ? 0 : phonOf(hz, now),
    heard,
    weight_db: aWeightDb(hz),
  };
}

/** One line of the chart: every pitch and how strong it must be. */
export function contour(phon: number): [number, number][] {
  if (!(phon >= PHON[0] && phon <= PHON[1])) throw new Error("the contours run from 20 to 80 phon");
  return HZ.map((hz) => [hz, levelDb(hz, phon)]);
}
