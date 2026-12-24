/**
 * Two points, one touch, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/touch_two_point.py` — the measured places, the rule of the
 * calm fibre between, where a touch lands, and the body's shares of skin and fibres — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the skin under the points and the row of places follow the slider at once. There is no
 * route; a change to the model is made in Python first. The draws are the site's Mulberry32
 * (`./stroop`).
 */

import { draw } from "./stroop";

/** The engine's `Place`: the gap people needed and how far apart the fibres end, mm. */
interface Place {
  measured_mm: number;
  spacing_mm: number;
}

type PlaceKey =
  | "fingertip"
  | "palm"
  | "forehead"
  | "sole"
  | "hand_back"
  | "foot_back"
  | "forearm"
  | "lower_back"
  | "thigh"
  | "shoulder"
  | "calf";

export type PartKey = "hands" | "face" | "head" | "trunk" | "arms" | "legs" | "soles";

const place = (measured_mm: number, spacing_mm: number): Place => ({ measured_mm, spacing_mm });

export const PLACES: Record<PlaceKey, Place> = {
  fingertip: place(2.5, 1.2),
  palm: place(7.5, 3.55),
  forehead: place(11.5, 2.35),
  sole: place(14.0, 3.7),
  hand_back: place(15.5, 6.35),
  foot_back: place(22.0, 7.25),
  forearm: place(23.5, 6.35),
  lower_back: place(24.5, 7.5),
  thigh: place(27.0, 7.25),
  shoulder: place(31.0, 6.35),
  calf: place(37.5, 7.25),
};

/** Skin (cm²) and touch fibres of the body's parts. */
export const PARTS: Record<PartKey, readonly [number, number]> = {
  hands: [368, 33000],
  face: [675, 46000],
  head: [516, 8625],
  trunk: [4544, 41661],
  arms: [2769, 35335],
  legs: [5722, 56186],
  soles: [400, 7916],
};

export const GAP_MM: readonly [number, number] = [1.0, 50.0];
export const SEED = 1834;

/** The engine's `Touch`: the place, the gap between the points, the grid's shift in spacings. */
export interface Touch {
  place: PlaceKey;
  gap_mm: number;
  shift: number;
}

/** The engine's `TouchFigures`. */
export interface TouchFigures {
  spacing_mm: number;
  per_cm2: number;
  sure_mm: number;
  chance: number;
  measured_mm: number;
  needed: number;
  felt: boolean;
  places: number;
  first: number;
  second: number;
  calm: number;
}

/** The engine's `PartFigures`. */
export interface PartFigures {
  skin: number;
  fibres: number;
  times: number;
}

export const isPlace = (key: string): key is PlaceKey => Object.hasOwn(PLACES, key);

/** The engine's `Touch.__post_init__`: the same bounds, the same refusals. */
function checkTouch(touch: Touch): void {
  if (!isPlace(touch.place)) throw new Error(`the place is one of ${Object.keys(PLACES).join(", ")}`);
  if (!(Number.isFinite(touch.gap_mm) && touch.gap_mm >= GAP_MM[0] && touch.gap_mm <= GAP_MM[1])) {
    throw new Error("the points stand 1 to 50 mm apart");
  }
  if (!(Number.isFinite(touch.shift) && touch.shift >= 0 && touch.shift < 1)) {
    throw new Error("the grid is shifted by naught to under one spacing");
  }
}

/** The two fibres stirred: the nearest to either point. */
function landed(touch: Touch): [number, number] {
  const half = touch.gap_mm / 2 / PLACES[touch.place].spacing_mm;
  return [Math.floor(-half - touch.shift + 0.5), Math.floor(half - touch.shift + 0.5)];
}

/** The share of all shifts with a calm fibre between the two stirred. */
function chance(at: PlaceKey, gap_mm: number): number {
  return Math.min(1, Math.max(0, gap_mm / PLACES[at].spacing_mm - 1));
}

/** The grid's shift at the `count`-th touch elsewhere. */
export function landing(count: number): number {
  return draw(SEED, count);
}

export function figures(touch: Touch): TouchFigures {
  checkTouch(touch);
  const { measured_mm, spacing_mm } = PLACES[touch.place];
  const [first, second] = landed(touch);
  return {
    spacing_mm,
    per_cm2: (10 / spacing_mm) ** 2,
    sure_mm: 2 * spacing_mm,
    chance: chance(touch.place, touch.gap_mm),
    measured_mm,
    needed: measured_mm / spacing_mm,
    felt: touch.gap_mm >= measured_mm,
    places: Object.values(PLACES).filter((other) => touch.gap_mm >= other.measured_mm).length,
    first,
    second,
    calm: Math.max(0, second - first - 1),
  };
}

/** Every part's share of the skin and of the touch fibres. */
export function body(): Record<PartKey, PartFigures> {
  const parts = Object.values(PARTS);
  const allSkin = parts.reduce((sum, [area]) => sum + area, 0);
  const allFibres = parts.reduce((sum, [, count]) => sum + count, 0);
  const shares = (key: PartKey): PartFigures => {
    const [area, count] = PARTS[key];
    const skin = area / allSkin;
    const fibres = count / allFibres;
    return { skin, fibres, times: fibres / skin };
  };
  return {
    hands: shares("hands"),
    face: shares("face"),
    head: shares("head"),
    trunk: shares("trunk"),
    arms: shares("arms"),
    legs: shares("legs"),
    soles: shares("soles"),
  };
}
