/**
 * The skin of a cuttlefish (`backend/staunlabor/domain/experiments/cuttlefish_skin.py`) in the browser: how wide the dots of
 * pigment are pulled, what they cover, the colour that makes from afar, how far it is from the ground's, the openings that
 * come nearest and the way there, line for line, held to the engine by `simulate.test.ts` over `cases/camouflage.json`.
 *
 * Why here: the dots follow every step of a slider and every frame of a change. The engine is the authority; a change
 * begins there.
 */

import type { Rgb } from "./colour";

const OPEN_UM = 300.0;
const GROWTH = 6.0;
export const DOTS = [11, 11, 20] as const;
/** What a dot of each kind lets through of red, green and blue light: yellow, red, brown. */
export const PIGMENTS: readonly Rgb[] = [
  [0.88, 0.62, 0.08],
  [0.72, 0.16, 0.06],
  [0.07, 0.045, 0.03],
];
export const LAYER = 0.8;
export type Ground = "sand" | "gravel" | "rock" | "weed";
/** What the grounds throw back of red, green and blue light. */
export const GROUNDS: Readonly<Record<Ground, Rgb>> = {
  sand: [0.59, 0.46, 0.31],
  gravel: [0.27, 0.19, 0.11],
  rock: [0.2, 0.105, 0.055],
  weed: [0.11, 0.19, 0.06],
};
const JUST = 2.3;
const FILM_PER_S = 20.0;
const OPENING = 4.41;
const CLOSING = 5.9;

/** From the screen's linear red, green and blue to X, Y, Z (sRGB, D65). */
const TO_XYZ: readonly Rgb[] = [
  [0.4124, 0.3576, 0.1805],
  [0.2126, 0.7152, 0.0722],
  [0.0193, 0.1192, 0.9505],
];

/** The engine's `Setup`: how far the dots of each kind are open, per cent of the way in area, and the ground. */
export interface Setup {
  yellow: number;
  red: number;
  brown: number;
  ground: Ground;
}

/** The engine's `CamouflageFigures`. */
export interface CamouflageFigures {
  wide_um: Rgb;
  covered: number;
  skin: Rgb;
  light: number;
  ground: Rgb;
  difference: number;
  looks: "same" | "lighter" | "darker" | "tint";
}

export function isGround(name: unknown): name is Ground {
  return typeof name === "string" && Object.hasOwn(GROUNDS, name);
}

const sharesOf = (setup: Setup): Rgb => [setup.yellow, setup.red, setup.brown];

/** The engine's `Setup.__post_init__`. */
function check(setup: Setup): void {
  if (!sharesOf(setup).every((share) => share >= 0 && share <= 100)) throw new Error("a dot is open 0 to 100 per cent");
  if (!isGround(setup.ground)) throw new Error(`the ground is one of ${Object.keys(GROUNDS).join(", ")}`);
}

function areaMm2(share: number): number {
  const widest = Math.PI * (OPEN_UM / 2000) ** 2;
  const rest = widest / GROWTH;
  return rest + (share / 100) * (widest - rest);
}

const cover = (dots: number, area: number) => -Math.expm1(-dots * area);

const perChannel = (of: (k: number) => number): Rgb => [of(0), of(1), of(2)];

function skin(shares: Rgb): Rgb {
  const covers = shares.map((share, i) => cover(DOTS[i], areaMm2(share)));
  return perChannel((k) => LAYER * covers.reduce((left, c, i) => left * (1 - c * (1 - PIGMENTS[i][k])), 1));
}

const bend = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);

const weigh = (row: Rgb, colour: Rgb) => row[0] * colour[0] + row[1] * colour[1] + row[2] * colour[2];

function lab(colour: Rgb): Rgb {
  const [x, y, z] = TO_XYZ.map((row) => bend(weigh(row, colour) / weigh(row, [1, 1, 1])));
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

function difference(one: Rgb, other: Rgb): number {
  const [a, b] = [lab(one), lab(other)];
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function looksOf(one: Rgb, other: Rgb): CamouflageFigures["looks"] {
  const apart = difference(one, other);
  if (Math.floor(10 * apart + 0.5) / 10 <= JUST) return "same";
  const lift = lab(one)[0] - lab(other)[0];
  if (Math.abs(lift) < apart / 2) return "tint";
  return lift > 0 ? "lighter" : "darker";
}

export function figures(setup: Setup): CamouflageFigures {
  check(setup);
  const areas = sharesOf(setup).map(areaMm2);
  const now = skin(sharesOf(setup));
  const ground = GROUNDS[setup.ground];
  return {
    wide_um: perChannel((i) => 2000 * Math.sqrt(areas[i] / Math.PI)),
    covered: cover(
      1,
      areas.reduce((sum, area, i) => sum + DOTS[i] * area, 0),
    ),
    skin: now,
    light: weigh(TO_XYZ[1], now),
    ground,
    difference: difference(now, ground),
    looks: looksOf(now, ground),
  };
}

/** The first of the openings `yellows × reds × browns` whose skin is nearest to `aim`, as Python's `min` over `product`. */
function nearest([yellows, reds, browns]: readonly number[][], aim: Rgb): Rgb {
  let best: Rgb = [yellows[0], reds[0], browns[0]];
  let least = Infinity;
  for (const yellow of yellows) {
    for (const red of reds) {
      for (const brown of browns) {
        const apart = difference(skin([yellow, red, brown]), aim);
        if (apart < least) {
          least = apart;
          best = [yellow, red, brown];
        }
      }
    }
  }
  return best;
}

const TENS = Array.from({ length: 11 }, (_, i) => 10 * i);
/** The matches found: each ground's is looked for once, as the engine keeps it. */
const FOUND = new Map<Ground, Setup>();

/** The openings, in whole per cent, whose skin comes nearest to the ground: in tens, then in threes and in ones round the best. */
export function match(ground: Ground): Setup {
  const kept = FOUND.get(ground);
  if (kept) return kept;
  const aim = GROUNDS[ground];
  let best = nearest([TENS, TENS, TENS], aim);
  for (const step of [3, 1]) {
    const near = best.map((share) => [-3, -2, -1, 0, 1, 2, 3].map((k) => Math.min(100, Math.max(0, share + step * k))));
    best = nearest(near, aim);
  }
  const found: Setup = { yellow: best[0], red: best[1], brown: best[2], ground };
  FOUND.set(ground, found);
  return found;
}

function takesS(start: number, end: number): number {
  if (start === end) return 0;
  return (end > start ? OPENING : CLOSING) / FILM_PER_S;
}

/** How long until the last dot has arrived, s. */
export function changeS(start: Setup, end: Setup): number {
  const ends = sharesOf(end);
  return Math.max(...sharesOf(start).map((share, i) => takesS(share, ends[i])));
}

/** The skin `seconds` after the muscles were told to go from `start` to `end`, on `end`'s ground. */
export function moved(start: Setup, end: Setup, seconds: number): Setup {
  if (!(seconds >= 0)) throw new Error("the time since the change began is not negative");
  const now = (a: number, b: number) => {
    const takes = takesS(a, b);
    return seconds >= takes ? b : a + ((b - a) * seconds) / takes;
  };
  return {
    ...end,
    yellow: now(start.yellow, end.yellow),
    red: now(start.red, end.red),
    brown: now(start.brown, end.brown),
  };
}
