/**
 * What the page "Why mountains have roots" holds: the thing afloat, its three
 * settings, what has come off the top and how long ago (`Setup`), and what
 * follows from it. Pure, apart from the page (`iceberg-page.tsx`), so that the
 * page keeps only the play and the controls (`iceberg-controls.tsx`) their
 * sliders. Every number is the port's (`simulate/iceberg.ts`).
 */

import type { IcebergRequest } from "@/shared/types/experiments";
import { settingNumber, type CheckSetting } from "./check-setting";
import {
  ALPS_VISCOSITY,
  ALPS_WIDTH_KM,
  liftM,
  onTheWay,
  relaxYears,
  RESTED,
  TODAY_YEARS,
  topLowerM,
  type Block,
  type Sheet,
} from "./simulate/iceberg";

export const THINGS = ["berg", "mountain", "sheet"] as const;
export type Thing = (typeof THINGS)[number];

/** A slice that comes off the top or goes on it, m. */
export const SLICE = { berg: 10, mountain: 1000 } as const;
/** The height sliders' upper ends, m: the tallest iceberg measured stood 168 m high. */
export const HIGHEST = { berg: 170, mountain: 8000 } as const;
/** How many years after the ice the page follows the land. */
export const FOLLOWED_YEARS = 30_000;

/** Everything the reader sets, and what has been cut. */
export interface Setup {
  thing: Thing;
  berg: Block;
  mountain: Block;
  sheet: Sheet;
  /** What has come off the block's top in all, m; below zero, what was piled on. */
  cut: number;
  /** How far the block lay below its place of rest after the last slice, m. */
  from: number;
  /** Whether the ice sheet has melted. */
  melted: boolean;
  /** The time since the last slice or the ice; for the iceberg, which needs no
   *  years, simply counted in its own times. */
  years: number;
}

export function startOf(start: IcebergRequest): Setup {
  return { thing: "berg", ...start, cut: 0, from: 0, melted: false, years: 0 };
}

/** The time in which most of the way is done; the iceberg's is not worked out and counts as one. */
export function timeOf(setup: Setup): number {
  if (setup.thing === "berg") return 1;
  if (setup.thing === "mountain") return relaxYears(ALPS_VISCOSITY, ALPS_WIDTH_KM, setup.mountain.under);
  return relaxYears(setup.sheet.viscosity, setup.sheet.width_km, setup.sheet.under);
}

/** When the film of the last slice, or of the land's rise, is over. */
export function endOf(setup: Setup): number {
  return setup.thing === "sheet" ? FOLLOWED_YEARS : RESTED * timeOf(setup);
}

/** How far the block still lies below its place of rest (above it: below zero), m. */
export function sunkOf(setup: Setup): number {
  // After the film's end the last quarter of a per cent is let go, or no figure would ever come to rest.
  if (setup.years >= endOf(setup)) return 0;
  return onTheWay(setup.from, 0, setup.years / timeOf(setup));
}

/** The setup with a slice of `slice` metres off the block's top; below zero, piled on. */
export function sliced(setup: Setup, slice: number): Setup {
  if (setup.thing === "sheet") return setup;
  const block = setup[setup.thing];
  return {
    ...setup,
    [setup.thing]: { ...block, height_m: block.height_m - topLowerM(block, slice) },
    cut: setup.cut + slice,
    from: sunkOf(setup) + liftM(block, slice),
    years: 0,
  };
}

/** The setup before any slice and with the ice back on the land. */
export function undone(setup: Setup): Setup {
  const calm = { ...setup, cut: 0, from: 0, melted: false, years: 0 };
  if (setup.thing === "sheet") return calm;
  const block = setup[setup.thing];
  return { ...calm, [setup.thing]: { ...block, height_m: block.height_m + topLowerM(block, setup.cut) } };
}

/** The setup a check case asks for: its thing at rest, then its slice taken off
 *  and risen, or its years gone by since the ice. */
export function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const thing = THINGS.find((one) => one === setting.thing) ?? current.thing;
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  const calm = { ...current, thing, cut: 0, from: 0, melted: false, years: 0 };
  if (thing === "sheet") {
    const { ice_m, under, width_km, viscosity } = current.sheet;
    const sheet = {
      ice_m: n("ice_m", ice_m),
      under: n("under", under),
      width_km: n("width_km", width_km),
      viscosity: n("viscosity", viscosity),
    };
    return { ...calm, sheet, melted: true, years: n("years", TODAY_YEARS) };
  }
  const { height_m, density, under } = current[thing];
  const block = { height_m: n("height_m", height_m), density: n("density", density), under: n("under", under) };
  const cut = n("cut_m", 0);
  const next = { ...calm, [thing]: block };
  if (cut === 0) return next;
  const after = sliced(next, cut);
  return { ...after, years: endOf(after) };
}
