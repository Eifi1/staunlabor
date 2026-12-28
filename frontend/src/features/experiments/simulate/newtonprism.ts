/**
 * White is not a pure light, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/prism_dispersion.py`: where each
 * colour lands behind one prism and behind two, what a slit lets through or a stick takes out, and the colours of both; held to it by
 * `simulate.test.ts`.
 *
 * Why here: the page moves the slit along the fan frame by frame. Closed forms, no time loop. A change to the model is made in Python first.
 */

import { lamp, onScreen, seen, tristimulus, WAVELENGTHS_NM, type Rgb } from "./colour";

const SELLMEIER: readonly (readonly [number, number])[] = [
  [1.03961212, 0.00600069867],
  [0.231792344, 0.0200179144],
  [1.01046945, 103.560653],
];
export const APEX_DEG = 60;
export const MIDDLE_NM = 550;
const ROOM_MM = 2000;
export const BEAM_MM = 2;
const SUN_K = 5772;
export const LIGHT_NM: readonly [number, number] = [400, 700];
export const WIDTH_MM: readonly [number, number] = [1, 40];
const TINTED = 0.9;
export const ARRANGEMENTS = ["fan", "again", "joined", "without"] as const;
export type Arrangement = (typeof ARRANGEMENTS)[number];

/** The engine's `Setup`. */
export interface Setup {
  arrangement: Arrangement;
  nm: number;
  width_mm: number;
}

/** The engine's `PrismFigures`. */
export interface PrismFigures {
  index: number;
  turned_deg: number;
  spread_deg: number;
  fan_mm: number;
  band_nm: [number, number];
  band_pct: number;
  shown_mm: number;
  band_rgb: Rgb;
  rest_rgb: Rgb;
  tinted: boolean;
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (angle: number) => (angle * 180) / Math.PI;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!ARRANGEMENTS.includes(s.arrangement)) {
    throw new Error(`the arrangement must be one of ${ARRANGEMENTS.join(", ")}`);
  }
  const bounds: [string, number, readonly [number, number]][] = [
    ["the wavelength, nm,", s.nm, LIGHT_NM],
    ["the width, mm,", s.width_mm, WIDTH_MM],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

function indexAt(nm: number): number {
  const um2 = (nm / 1000) ** 2;
  return Math.sqrt(1 + SELLMEIER.reduce((sum, [b, c]) => sum + (b * um2) / (um2 - c), 0));
}

function leastDeg(n: number, apexDeg: number): number {
  const half = rad(apexDeg / 2);
  return deg(2 * (Math.asin(n * Math.sin(half)) - half));
}

function turnDeg(n: number, apexDeg: number, incidenceDeg: number): number {
  const inside = Math.asin(Math.sin(rad(incidenceDeg)) / n);
  const leaves = Math.asin(n * Math.sin(rad(apexDeg) - inside));
  return incidenceDeg + deg(leaves) - apexDeg;
}

const INCIDENCE_DEG = (leastDeg(indexAt(MIDDLE_NM), APEX_DEG) + APEX_DEG) / 2;

/** The angle the first prism turns a colour by, as it stands on the page, degrees. */
export function turnedDeg(nm: number): number {
  return turnDeg(indexAt(nm), APEX_DEG, INCIDENCE_DEG);
}

const MIDDLE_DEG = turnedDeg(MIDDLE_NM);
const furtherDeg = (nm: number) => turnedDeg(nm) - MIDDLE_DEG;

/** Where a colour's beam has its middle on the board, mm from the green's towards violet. */
export function boardMm(nm: number): number {
  return ROOM_MM * Math.tan(rad(furtherDeg(nm)));
}

/** How much further towards violet than on the board it lands on the wall behind the second prism, mm. */
export function carriedMm(nm: number): number {
  const first = furtherDeg(nm);
  const second = turnDeg(indexAt(nm), APEX_DEG, INCIDENCE_DEG - first) - MIDDLE_DEG;
  return ROOM_MM * Math.tan(rad(first + second));
}

function atBoard(mm: number): number {
  let [low, high] = LIGHT_NM;
  if (mm >= boardMm(low)) return low;
  if (mm <= boardMm(high)) return high;
  for (let i = 0; i < 50; i += 1) {
    const middle = (low + high) / 2;
    if (boardMm(middle) > mm) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The beam's spectrum and where each of its wavelengths meets the board: the same at every setting. */
const WHITE = lamp(SUN_K).map((power, k) =>
  WAVELENGTHS_NM[k] >= LIGHT_NM[0] && WAVELENGTHS_NM[k] <= LIGHT_NM[1] ? power : 0,
);
const PLACES = WAVELENGTHS_NM.map(boardMm);
const WHITE_Y = tristimulus(WHITE)[1];

function shares(setup: Setup): number[] {
  const middle = boardMm(setup.nm);
  const half = setup.width_mm / 2;
  return PLACES.map((at) => {
    const inside = Math.min(at + BEAM_MM / 2, middle + half) - Math.max(at - BEAM_MM / 2, middle - half);
    return Math.max(0, inside) / BEAM_MM;
  });
}

function bright(rgb: Rgb): Rgb {
  const top = Math.max(...rgb);
  return onScreen(rgb.map((c) => c / top));
}

function shownMm(arrangement: Arrangement, fan: number, again: number): number {
  if (arrangement === "fan") return fan;
  return arrangement === "again" ? again : BEAM_MM;
}

export function figures(setup: Setup): PrismFigures {
  checkSetup(setup);
  const middle = boardMm(setup.nm);
  const half = setup.width_mm / 2;
  const reach = half + BEAM_MM / 2;
  const [short, long] = [atBoard(middle + reach), atBoard(middle - reach)];
  const upper = Math.min(middle + half, boardMm(short) + BEAM_MM / 2) + carriedMm(short);
  const lower = Math.max(middle - half, boardMm(long) - BEAM_MM / 2) + carriedMm(long);
  const [violet, red] = LIGHT_NM;
  const fan = boardMm(violet) - boardMm(red) + BEAM_MM;
  const parts = shares(setup);
  const rest = bright(
    seen(
      WHITE,
      parts.map((share) => 1 - share),
    ),
  );
  return {
    index: indexAt(setup.nm),
    turned_deg: turnedDeg(setup.nm),
    spread_deg: furtherDeg(violet) - furtherDeg(red),
    fan_mm: fan,
    band_nm: [short, long],
    band_pct: (100 * tristimulus(WHITE.map((power, k) => power * parts[k]))[1]) / WHITE_Y,
    shown_mm: shownMm(setup.arrangement, fan, upper - lower),
    band_rgb: bright(seen(WHITE, parts)),
    rest_rgb: rest,
    tinted: Math.min(...rest) < TINTED,
  };
}
