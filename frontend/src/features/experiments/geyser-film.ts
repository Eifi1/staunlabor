/**
 * The film of the geyser's page: which moment of the shaft's cycle its clock
 * shows, however long the shaft takes. The wait runs in 24 seconds, the first
 * splash stands still for four, for it is the moment the page is about, and the
 * shaft empties in seven. A shaft heated too weakly has no eruption to run
 * towards: its wait goes on until the reader stops it.
 *
 * Every temperature and level is the port's (`simulate/geyser.ts`); only the
 * splash's and the jet's rise and fall are drawn here, not computed.
 */

import {
  AREA_M2,
  boilingC,
  erupting,
  LONGEST_S,
  PARCELS,
  readyC,
  SPLASH_M,
  stateAt,
  SURFACE_C,
  thrownM3,
  type Cycle,
  type Shaft,
  type State,
} from "./simulate/geyser";

const WAIT_S = 24;
const SPLASH_S = 4;
const EMPTY_S = 7;
/** The film's whole length, for a shaft that erupts. */
export const FILM_S = WAIT_S + SPLASH_S + EMPTY_S;
/** "To the eruption": two seconds before the splash. */
export const JUMP_S = WAIT_S - 2;
/** A boiling spring's top boils from here on. */
const SPRING_S = 16;

export type Phase = "filling" | "heating" | "simmering" | "spring" | "splash" | "erupting";

/** What the film shows now: the shaft, the seconds since the last eruption
 *  ended, how high the jet stands (0 to 1 of its full height), how much faster
 *  than life the clock runs (`null` while it stands still), and how many
 *  degrees the parcel that has to boil next still lacks. */
export interface Moment {
  phase: Phase;
  state: State;
  seconds: number;
  jet: number;
  rate: number | null;
  missing_c: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function waiting(shaft: Shaft, way: Cycle, clock: number): Moment {
  const erupts = way.erupts_s;
  const rate = erupts === null ? (way.boils_s ?? LONGEST_S) / SPRING_S : erupts / WAIT_S;
  const seconds = Math.min(erupts ?? LONGEST_S, clock * rate);
  const state = stateAt(way, seconds);
  const boils = way.boils_s !== null && seconds >= way.boils_s;
  const top = Math.max(0, SURFACE_C - state.temps_c[PARCELS - 1]);
  const middle = Math.max(0, readyC(shaft.depth_m) - state.temps_c[1]);
  const full = seconds >= way.full_s;
  const phase = boils ? (erupts === null ? "spring" : "simmering") : full ? "heating" : "filling";
  return { phase, state, seconds, jet: 0, rate, missing_c: boils ? middle : top };
}

/** The shaft as the film's clock has it. */
export function momentAt(shaft: Shaft, way: Cycle, clock: number): Moment {
  if (way.erupts_s === null || clock < WAIT_S) return waiting(shaft, way, clock);
  const seconds = way.erupts_s;
  const last = way.states[way.states.length - 1];
  const splash = clamp01((clock - WAIT_S) / SPLASH_S);
  if (splash < 1) {
    // The water leaves in the first half second; then the picture stands.
    const out = SPLASH_M * clamp01(splash * 8);
    const state = { level_m: shaft.depth_m - out, temps_c: last.temps_c };
    return {
      phase: "splash",
      state,
      seconds,
      jet: 0.18 * Math.sin(Math.PI * clamp01(splash * 4)),
      rate: null,
      missing_c: 0,
    };
  }
  const share = clamp01((clock - WAIT_S - SPLASH_S) / EMPTY_S);
  const begun = (SPLASH_M * AREA_M2) / thrownM3(shaft);
  return {
    phase: "erupting",
    state: erupting(shaft, way, begun + share * (1 - begun)),
    seconds: seconds + share * way.lasts_s,
    jet: Math.min(1, share / 0.12, (1 - share) / 0.35),
    rate: way.lasts_s / EMPTY_S,
    missing_c: 0,
  };
}

/** The depths between which parcel `j` stands, counted from the water's surface down; `null` where there is none. */
export function parcelSpan(depth: number, level: number, j: number): { top: number; bottom: number } | null {
  const parcel = depth / PARCELS;
  const top = Math.max(0, level - (j + 1) * parcel);
  const bottom = level - j * parcel;
  return bottom - top > 1e-6 ? { top, bottom } : null;
}

/** Whether a parcel boils: at its top, where the least water weighs on it. */
export const boilsAt = (hot: number, top: number) => hot >= boilingC(top) - 0.05;
