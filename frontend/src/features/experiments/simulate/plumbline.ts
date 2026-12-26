/**
 * The mountain and the plumb line, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/plumb_line_mountain.py` — the mountain's sideways pull summed over rings and
 * directions, a line's lean, the Earth's density that fits the measured one, the best place and the page's figures —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the drawing and the charts follow the sliders at once. Sums only, no time loop. Not ported: the page's
 * start, which the page takes from the defaults. A change to the model is made in Python first.
 */

import type { PlumblineRequest } from "@/shared/types/experiments";

const EARTH_M = 6_371_000;
const ARCSEC = 648_000 / Math.PI;
export const MEASURED_ARCSEC = 11.6;
const LINE_M = 3.048;
const RINGS = 160;
const WAYS = 90;
const GOLDEN = (Math.sqrt(5) - 1) / 2;
const CLOSE = 1e-4;
export const HEIGHT_M = [50, 5000];
export const SLOPE_DEG = [10, 60];
export const ROCK_KG_M3 = [1000, 6000];
export const EARTH_KG_M3 = [1000, 12_000];

/** The engine's `Setup`. */
export type Setup = PlumblineRequest;

/** The engine's `PlumblineFigures`. */
export interface PlumblineFigures {
  lean_arcsec: number;
  sum_arcsec: number;
  aside_mm: number;
  earth_times: number | null;
  side_m: number;
  round_arcsec: number;
  stars_arcsec: number;
}

function within(value: number, ends: number[], says: string): void {
  if (!(Number.isFinite(value) && value >= ends[0] && value <= ends[1])) throw new Error(says);
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!["cone", "pyramid", "dome"].includes(setup.shape)) {
    throw new Error("the mountain is a cone, a pyramid or a dome");
  }
  within(setup.height_m, HEIGHT_M, "the mountain is 50 to 5000 m high");
  within(setup.slope_deg, SLOPE_DEG, "the flanks slope 10 to 60 degrees");
  within(setup.share, [0, 1], "the stations stand between the foot and the top");
  within(setup.rock_kg_m3, ROCK_KG_M3, "the rock has 1000 to 6000 kg/m³");
  within(setup.earth_kg_m3, EARTH_KG_M3, "the Earth has 1000 to 12000 kg/m³");
}

export function halfWidthM(setup: Setup): number {
  if (setup.shape === "dome") return setup.height_m;
  return setup.height_m / Math.tan((setup.slope_deg * Math.PI) / 180);
}

function sideM(setup: Setup): number {
  if (setup.shape === "dome") return setup.height_m * Math.sqrt(1 - setup.share ** 2);
  return halfWidthM(setup) * (1 - setup.share);
}

function landM(setup: Setup, foot: number, x: number, y: number): number {
  if (setup.shape === "dome") return Math.sqrt(Math.max(0, foot * foot - x * x - y * y));
  const out = setup.shape === "pyramid" ? Math.max(Math.abs(x), Math.abs(y)) : Math.sqrt(x * x + y * y);
  return setup.height_m * Math.max(0, 1 - out / foot);
}

function pullM(setup: Setup): number {
  if (setup.share === 1) return 0;
  const station = sideM(setup);
  const level = setup.share * setup.height_m;
  const foot = halfWidthM(setup);
  const ring = ((setup.shape === "pyramid" ? Math.sqrt(5) : 2) * foot) / RINGS;
  let total = 0;
  for (let i = 0; i < WAYS; i += 1) {
    const way = (Math.PI * (i + 0.5)) / WAYS;
    const towards = Math.cos(way);
    const across = Math.sin(way);
    let row = 0;
    for (let j = 0; j < RINGS; j += 1) {
      const r = ring * (j + 0.5);
      const h = landM(setup, foot, station - r * towards, r * across) - level;
      row += h / Math.sqrt(r * r + h * h);
    }
    total += towards * row;
  }
  return (2 * total * ring * Math.PI) / WAYS;
}

const earthM = (density: number) => (4 / 3) * Math.PI * EARTH_M * density;

export function leanArcsec(setup: Setup): number {
  checkSetup(setup);
  return Math.atan((setup.rock_kg_m3 * pullM(setup)) / earthM(setup.earth_kg_m3)) * ARCSEC;
}

export function matchingKgM3(setup: Setup): number {
  checkSetup(setup);
  return (setup.rock_kg_m3 * pullM(setup)) / (earthM(1) * Math.tan(MEASURED_ARCSEC / 2 / ARCSEC));
}

export function bestPlace(setup: Setup): number {
  checkSetup(setup);
  const pullAt = (share: number) => pullM({ ...setup, share });
  let [low, high] = [0, 1];
  let [left, right] = [1 - GOLDEN, GOLDEN];
  let [atLeft, atRight] = [pullAt(left), pullAt(right)];
  while (high - low > CLOSE) {
    if (atLeft > atRight) {
      [high, right, atRight] = [right, left, atLeft];
      left = high - GOLDEN * (high - low);
      atLeft = pullAt(left);
    } else {
      [low, left, atLeft] = [left, right, atRight];
      right = low + GOLDEN * (high - low);
      atRight = pullAt(right);
    }
  }
  return (low + high) / 2;
}

export function figures(setup: Setup): PlumblineFigures {
  const lean = leanArcsec(setup);
  const side = sideM(setup);
  const apart = ((2 * side) / EARTH_M) * ARCSEC;
  const slant = Math.tan(lean / ARCSEC);
  return {
    lean_arcsec: lean,
    sum_arcsec: 2 * lean,
    aside_mm: LINE_M * 1000 * Math.sin(lean / ARCSEC),
    earth_times: slant > 0 ? 1 / slant : null,
    side_m: side,
    round_arcsec: apart,
    stars_arcsec: apart + 2 * lean,
  };
}
