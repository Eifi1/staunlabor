/**
 * A clock made of two clocks (the page `zircon`), in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/uranium_lead.py` — two kinds of uranium turning into
 * two kinds of lead, the ages both clocks and the two leads alone tell, one sudden loss of
 * lead, the line through grains that lost different shares, and Patterson's meteorites — held
 * to it by `simulate.test.ts`.
 *
 * Why here: the crystal grows old at 60 frames a second and three sliders move both drawings.
 * Closed forms and two halvings, no time loop. Not ported: the page's start, which comes with
 * the defaults. A change to the model is made in Python first.
 */

export const RATE_238 = 1.55125e-4;
export const RATE_235 = 9.8485e-4;
export const TODAY = 137.88;
/** Patterson's constants of 1956, in the same order. */
export const PATTERSON = [1.537e-4, 9.72e-4, 137.8] as const;
export type Point = readonly [number, number];
/** Lead-206 and lead-207, each to one lead-204. */
export const METEORITES: readonly Point[] = [
  [50.28, 34.86],
  [19.27, 15.95],
  [19.48, 15.76],
  [9.55, 10.38],
  [9.46, 10.34],
];
export type SampleName = "jackhills" | "vermont";
/** Lead-207 to uranium-235 and lead-206 to uranium-238, spot by spot. */
export const SAMPLES: Readonly<Record<SampleName, readonly Point[]>> = {
  jackhills: [
    [74.56638, 0.982581],
    [72.23412, 0.963222],
    [73.69274, 0.976284],
  ],
  vermont: [
    [2.271, 0.2014],
    [1.941, 0.1712],
    [2.28, 0.2017],
    [2.313, 0.2051],
  ],
};
export const LINED: SampleName = "vermont";
export const GRAINS = [0.1, 0.3, 0.5, 0.7, 0.9] as const;
export const YOUNGEST_MYR = 100.0;
export const OLDEST_MYR = 4550.0;
export const SEARCHED_MYR = [-1000.0, 6000.0] as const;

/** The engine's `Setup`: the crystal's age, the loss and the look, 10⁶ years ago, and the share of lead lost. */
export interface Setup {
  age_myr: number;
  loss_myr: number;
  lost: number;
  now_myr: number;
}

/** The engine's `ZirconFigures`. */
export interface ZirconFigures {
  ratio_235: number;
  ratio_238: number;
  age_235_myr: number;
  age_238_myr: number;
  age_lead_myr: number;
  left_235: number;
  left_238: number;
  older_myr: number | null;
  younger_myr: number | null;
}

function setupOk(s: Setup): void {
  if (!(s.age_myr >= YOUNGEST_MYR && s.age_myr <= OLDEST_MYR)) {
    throw new Error(`the crystal is ${YOUNGEST_MYR} to ${OLDEST_MYR} million years old`);
  }
  if (!(s.loss_myr >= 0 && s.loss_myr <= s.age_myr && s.now_myr >= 0 && s.now_myr <= s.age_myr)) {
    throw new Error("the loss and the look fall between the crystal's birth and today");
  }
  if (!(s.lost >= 0 && s.lost <= 1)) throw new Error("a share of 0 to 1 of the lead is lost");
}

export function grown(rate: number, myr: number): number {
  return Math.expm1(rate * myr);
}

function clockMyr(rate: number, ratio: number): number {
  return Math.log1p(ratio) / rate;
}

type Line = readonly [slope: number, start: number];

function above(myr: number, [slope, start]: Line): number {
  return grown(RATE_238, myr) - start - slope * grown(RATE_235, myr);
}

/** Where the curve's height over the line falls to nought, from `inside`, where it is above. */
function halved(inside: number, outside: number, line: Line): number {
  let [within, beyond] = [inside, outside];
  for (let k = 0; k < 70; k += 1) {
    const middle = (within + beyond) / 2;
    if (above(middle, line) > 0) within = middle;
    else beyond = middle;
  }
  return Math.abs(within) < 1e-6 ? 0 : within;
}

/** The age at which lead-207 to lead-206 is `ratio`. */
function leadAgeMyr(ratio: number, rate238 = RATE_238, rate235 = RATE_235, today = TODAY): number {
  let [young, old]: [number, number] = [0, SEARCHED_MYR[1]];
  for (let k = 0; k < 70; k += 1) {
    const middle = (young + old) / 2;
    if (grown(rate235, middle) < ratio * today * grown(rate238, middle)) young = middle;
    else old = middle;
  }
  return young;
}

/** The least-squares line through `points`: its slope and its height at nought. */
export function fitted(points: readonly Point[]): Line {
  const along = points.reduce((sum, [x]) => sum + x, 0) / points.length;
  const up = points.reduce((sum, [, y]) => sum + y, 0) / points.length;
  const slope =
    points.reduce((sum, [x, y]) => sum + (x - along) * (y - up), 0) /
    points.reduce((sum, [x]) => sum + (x - along) ** 2, 0);
  return [slope, up - slope * along];
}

/** The two ages at which the grains' line meets the curve, the older first; none if it misses it. */
function crossings(points: readonly Point[]): readonly [number, number] | null {
  const line = fitted(points);
  if (line[0] <= 0) return null;
  const top = Math.log(RATE_238 / (line[0] * RATE_235)) / (RATE_235 - RATE_238);
  const [future, past] = SEARCHED_MYR;
  const inside = future < top && top < past;
  if (!(inside && above(top, line) > 0 && Math.max(above(future, line), above(past, line)) < 0)) return null;
  return [halved(top, past, line), halved(top, future, line)];
}

/** Lead to uranium in a grain that lost this share: 207 to 235 and 206 to 238. */
export function ratios(s: Setup, lost: number): Point {
  const whole = s.age_myr - s.now_myr;
  if (s.now_myr > s.loss_myr) return [grown(RATE_235, whole), grown(RATE_238, whole)];
  const since = s.loss_myr - s.now_myr;
  const after = (rate: number) => (1 - lost) * (grown(rate, whole) - grown(rate, since)) + grown(rate, since);
  return [after(RATE_235), after(RATE_238)];
}

function read([ratio235, ratio238]: Point, myr: number | null, ends: Point | null): ZirconFigures {
  const lead = ratio238 > 0 ? leadAgeMyr(ratio235 / ratio238 / TODAY) : 0;
  const passed = myr ?? lead;
  return {
    ratio_235: ratio235,
    ratio_238: ratio238,
    age_235_myr: clockMyr(RATE_235, ratio235),
    age_238_myr: clockMyr(RATE_238, ratio238),
    age_lead_myr: lead,
    left_235: Math.exp(-RATE_235 * passed),
    left_238: Math.exp(-RATE_238 * passed),
    older_myr: ends ? ends[0] : null,
    younger_myr: ends ? ends[1] : null,
  };
}

/** Whether the grains have lost lead by now and so lie apart, on a line. */
export function parted(s: Setup): boolean {
  return s.now_myr <= s.loss_myr && s.loss_myr < s.age_myr;
}

export function figures(s: Setup): ZirconFigures {
  setupOk(s);
  const ends = parted(s) ? crossings(GRAINS.map((lost) => ratios(s, lost))) : null;
  return read(ratios(s, s.lost), s.age_myr - s.now_myr, ends);
}

export function sample(name: SampleName, spot: number): ZirconFigures {
  const points = SAMPLES[name];
  const point = points.at(spot);
  if (spot < 0 || !point) throw new Error(`a measured spot of one of ${Object.keys(SAMPLES).join(", ")}`);
  return read(point, null, name === LINED ? crossings(points) : null);
}

export function meanLeadAgeMyr(name: SampleName): number {
  const points = SAMPLES[name];
  return points.reduce((sum, _, spot) => sum + sample(name, spot).age_lead_myr, 0) / points.length;
}

/** Patterson's reckoning of 1956: his meteorites' line, his constants. */
export function meteoriteAgeMyr(): number {
  return leadAgeMyr(fitted(METEORITES)[0], ...PATTERSON);
}
