/**
 * Where the soap bubble turns black, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/bubble_colours.py` — the light a thin
 * film sends back, its colour, how thick the draining film is by height and
 * time, Newton's colour for a thickness and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the picture is painted anew at every frame while the film drains.
 * Closed forms, no time loop. A change to the model is made in Python first.
 */

import { WAVELENGTHS_NM, lamp, linearRgb, seen, tristimulus, type Rgb } from "./colour";

export const INDEX = 1.333;
const DAYLIGHT_K = 5778.0;
const BLACK_FILM_NM = 4.0;
export const THICKEST_NM = 4000.0;
const MICRON_S = 10.0;
const POWER_N = 0.72;
const CURVE_P = 2.5;
const INCH_NM = 0.0254;
/** Newton's thickness of water for a colour, millionths of an inch: the order, the colour, the thickness. */
export const NEWTON: readonly (readonly [number, string, number])[] = [
  [1, "black", 3 / 8],
  [1, "dark", 3 / 2],
  [1, "blue", 9 / 5],
  [1, "white", 31 / 8],
  [1, "yellow", 16 / 3],
  [1, "orange", 6.0],
  [1, "red", 27 / 4],
  [2, "violet", 67 / 8],
  [2, "indigo", 77 / 8],
  [2, "blue", 21 / 2],
  [2, "green", 35 / 3],
  [2, "yellow", 61 / 5],
  [2, "orange", 13.0],
  [2, "red", 55 / 4],
  [2, "scarlet", 59 / 4],
  [3, "purple", 63 / 4],
  [3, "indigo", 116 / 7],
  [3, "blue", 351 / 20],
  [3, "green", 189 / 10],
  [3, "yellow", 61 / 3],
  [3, "red", 87 / 4],
];
export const BLACK_NM = 1500 * INCH_NM;
export const GREEN_NM = 550.0;
export const TIME_S: readonly [number, number] = [1.0, 300.0];
export const SPOT: readonly [number, number] = [0.0, 1.0];
export const VIEW_DEG: readonly [number, number] = [0.0, 90.0];

/** The engine's `Bubble`: seconds since the film was made, the height looked at, how steeply from above one looks. */
export interface Bubble {
  time_s: number;
  spot: number;
  view_deg: number;
}

/** The engine's `BubbleFigures`. */
export interface BubbleFigures {
  thick_nm: number;
  green_pct: number;
  bright: number;
  newton: number;
  black_from: number;
  black_at_s: number | null;
  detour_nm: number;
}

/** The engine's `Bubble.__post_init__`: the same bounds, the same refusals. */
function checkBubble(b: Bubble): void {
  const within = (value: number, [low, high]: readonly [number, number], what: string) => {
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(what);
  };
  within(b.time_s, TIME_S, "the film is 1 to 300 seconds old");
  within(b.spot, SPOT, "the spot is between the foot and the top");
  within(b.view_deg, VIEW_DEG, "one looks from the side, from above or in between");
}

/** cos θ₂ in the film for light that meets it at cos θ₁. */
export function insideCos(slantCos: number): number {
  return Math.sqrt(1 - (1 - slantCos * slantCos) / INDEX ** 2);
}

function share(thickNm: number, nm: number, slantCos = 1, bothTurned = false): number {
  if (!(Number.isFinite(thickNm) && thickNm >= 0 && nm > 0 && slantCos >= 0 && slantCos <= 1)) {
    throw new Error("a film is naught or more thick and met from the front");
  }
  const inner = insideCos(slantCos);
  const half = (2 * Math.PI * INDEX * thickNm * inner) / nm;
  const wave = bothTurned ? Math.cos(half) ** 2 : Math.sin(half) ** 2;
  const amplitudes = [
    (slantCos - INDEX * inner) / (slantCos + INDEX * inner),
    (INDEX * slantCos - inner) / (INDEX * slantCos + inner),
  ];
  let total = 0;
  for (const r of amplitudes) {
    const part = 4 * r * r * wave;
    const rest = (1 - r * r) ** 2;
    total += rest > 0 ? part / (rest + part) : 1;
  }
  return total / 2;
}

function most(): number {
  const r = (INDEX - 1) / (INDEX + 1);
  return (4 * r * r) / (1 + r * r) ** 2;
}

/** Daylight, its white and the most a film sends back, once: the same numbers the engine works out each time. */
const DAYLIGHT = lamp(DAYLIGHT_K);
const WHITE = linearRgb(tristimulus(DAYLIGHT));
const MOST = most();

/** The film's light under a white sky, as linear red, green and blue. */
export function colour(thickNm: number, slantCos = 1, bothTurned = false): Rgb {
  return seen(
    DAYLIGHT,
    WAVELENGTHS_NM.map((nm) => share(thickNm, nm, slantCos, bothTurned) / MOST),
    WHITE,
  );
}

/** The film's brightness to the eye at right angles. */
export function brightness(thickNm: number): number {
  const [r, g, b] = colour(thickNm);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function slid(place: number): number {
  return place <= 0 ? Infinity : ((4 * (1 - place)) / place) ** (1 / CURVE_P);
}

/** The film's thickness at `place`, a share of the height, `timeS` seconds after it was made. */
export function thicknessNm(timeS: number, place: number): number {
  const thick = 1000 * ((MICRON_S * slid(place)) / timeS) ** (1 / POWER_N);
  return thick < BLACK_NM ? BLACK_FILM_NM : Math.min(THICKEST_NM, thick);
}

function heightOf(thickNm: number, timeS: number): number {
  const u = timeS / (MICRON_S * (1000 / thickNm) ** POWER_N);
  return 1 / (1 + u ** CURVE_P / 4);
}

function newtonIndex(thickNm: number): number {
  const parts = thickNm / (1000 * INCH_NM);
  if (parts > 23) return -1;
  let nearest = 0;
  NEWTON.forEach(([, , at], k) => {
    if (Math.abs(at - parts) < Math.abs(NEWTON[nearest][2] - parts)) nearest = k;
  });
  return nearest;
}

export function figures(b: Bubble): BubbleFigures {
  checkBubble(b);
  const thick = thicknessNm(b.time_s, b.spot);
  const when = MICRON_S * (1000 / BLACK_NM) ** POWER_N * slid(b.spot);
  return {
    thick_nm: thick,
    green_pct: 100 * share(thick, GREEN_NM),
    bright: brightness(thick),
    newton: newtonIndex(thick),
    black_from: heightOf(BLACK_NM, b.time_s),
    black_at_s: Number.isFinite(when) ? when : null,
    detour_nm: 2 * INDEX * thick,
  };
}
