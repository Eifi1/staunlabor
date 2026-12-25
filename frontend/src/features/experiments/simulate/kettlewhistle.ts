/**
 * Why the kettle whistles, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/whistling_kettle.py` — how fast the
 * steam goes through the holes at a heat, the tone of the chamber and that of
 * the rings, which of the two is heard, and the spout's own tone next to it —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the drawing, the chart and the trick ask for many heats at once
 * while a slider moves. Closed forms, no time loop. A change to the model is
 * made in Python first.
 */

const STROUHAL = 0.2;
const SWITCH_RE = 2000;
const STEAM_KG_M3 = 0.59766;
const STEAM_M_S = 472.18;
const STEAM_PA_S = 12.231e-6;
const BOIL_J_KG = 2_256_440;
export const POWERS_W: readonly [number, number] = [50, 900];
export const HOLES_MM: readonly [number, number] = [2.5, 7];
export const WIDTHS_MM: readonly [number, number] = [20, 50];
export const GAPS_MM: readonly [number, number] = [4, 20];
export const SPOUTS_MM: readonly [number, number] = [20, 200];

/** The engine's `Whistle`: the heat into the steam, the holes, the chamber's width and depth, the spout. */
export interface Whistle {
  power_w: number;
  hole_mm: number;
  width_mm: number;
  gap_mm: number;
  spout_mm: number;
}

/** The engine's `WhistleFigures`. */
export interface WhistleFigures {
  steam_g_s: number;
  speed_ms: number;
  reynolds: number;
  switch_w: number;
  rings: boolean;
  chamber_hz: number;
  hz: number;
  path_mm: number;
  spout_n: number;
  spout_hz: number;
  off: number;
  spout_w: number | null;
}

function check(whistle: Whistle): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the heat into the steam, W,", whistle.power_w, POWERS_W],
    ["the hole, mm,", whistle.hole_mm, HOLES_MM],
    ["the chamber's width, mm,", whistle.width_mm, WIDTHS_MM],
    ["the plates' distance, mm,", whistle.gap_mm, GAPS_MM],
    ["the spout, mm,", whistle.spout_mm, SPOUTS_MM],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new RangeError(`${name} is ${low} to ${high}`);
    }
  }
}

/** The rings' law solved for the heat. */
function spoutW(hz: number, whistle: Whistle, switchW: number): number | null {
  const hole = whistle.hole_mm / 1000;
  const power = ((((hz * hole) / STROUHAL) * Math.PI * hole ** 2) / 4) * STEAM_KG_M3 * BOIL_J_KG;
  return Math.max(switchW, POWERS_W[0]) <= power && power <= POWERS_W[1] ? power : null;
}

/** The engine's `figures`: everything the page shows of one whistle at one heat. */
export function figures(whistle: Whistle): WhistleFigures {
  check(whistle);
  const hole = whistle.hole_mm / 1000;
  const steam = whistle.power_w / BOIL_J_KG;
  const speed = (4 * steam) / (Math.PI * hole ** 2 * STEAM_KG_M3);
  const switchW = (SWITCH_RE * Math.PI * STEAM_PA_S * hole * BOIL_J_KG) / 4;
  const rings = whistle.power_w >= switchW;
  const chamber = (STEAM_M_S / ((2 * Math.PI * whistle.width_mm) / 1000)) * Math.sqrt(whistle.hole_mm / whistle.gap_mm);
  const hz = rings ? (STROUHAL * speed) / hole : chamber;
  const lowest = STEAM_M_S / ((4 * whistle.spout_mm) / 1000);
  const number = 2 * Math.max(0, Math.floor((hz / lowest - 1) / 2 + 0.5)) + 1;
  const spout = number * lowest;
  const off = hz / spout - 1;
  return {
    steam_g_s: steam * 1000,
    speed_ms: speed,
    reynolds: (STEAM_KG_M3 * speed * hole) / STEAM_PA_S,
    switch_w: switchW,
    rings,
    chamber_hz: chamber,
    hz,
    path_mm: (speed / hz) * 1000,
    spout_n: number,
    spout_hz: spout,
    off: Math.abs(off) < 1e-9 ? 0 : off,
    spout_w: spoutW(spout, whistle, switchW),
  };
}
