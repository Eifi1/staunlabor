/**
 * One drawer too many, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/chest_tipping.py` — what holds a
 * chest of drawers over its front edge, what pulls it forward, the child that tips it and the strap that holds it — held to it by
 * `simulate.test.ts`.
 *
 * Why here: every slider changes the drawing at once. Closed forms, no time loop. The page's start comes with the defaults. A change to
 * the model is made in Python first.
 */

const GRAVITY = 9.81;
export const DRAWERS = 5;
const DRAWER_KG = 3;
const CLOTHES_KG_L = (8.5 * 0.45359237) / 28.316846592;
const CLIMB_SHARE = 1.08;
const CLIMB_MORE_M = 0.52 * 0.3048;
export const STRAP_M = 1;

export const CLOTHES_KG: readonly [number, number] = [0, 12];
export const REACH_M: readonly [number, number] = [0.1, 0.35];
export const DEPTH_M: readonly [number, number] = [0.35, 0.6];
export const BODY_KG: readonly [number, number] = [10, 60];
export const CHILD_KG: readonly [number, number] = [0, 30];

/** What the child at the front of an open drawer does. */
export type Child = "still" | "climbs";

/** The engine's `Setup`: drawers pulled out and how far, clothes in every drawer, the chest's depth and its cabinet's mass, the child. */
export interface Setup {
  open: number;
  reach_m: number;
  clothes_kg: number;
  depth_m: number;
  body_kg: number;
  child_kg: number;
  child: Child;
}

/** The engine's `ChestFigures`. */
export interface ChestFigures {
  centre_m: number;
  hold_nm: number;
  pull_nm: number;
  child_nm: number;
  spare_nm: number;
  still_kg: number | null;
  climbing_kg: number | null;
  tips_at: number | null;
  even: number;
  clothes_l: number;
  strap_n: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!(Number.isInteger(setup.open) && setup.open >= 0 && setup.open <= DRAWERS)) {
    throw new Error("the chest has five drawers");
  }
  if (setup.child !== "still" && setup.child !== "climbs") throw new Error("the child keeps still or climbs");
  const bounds: [number, readonly [number, number], string][] = [
    [setup.reach_m, REACH_M, "a drawer comes out 0.1 to 0.35 m"],
    [setup.clothes_kg, CLOTHES_KG, "a drawer holds 0 to 12 kg"],
    [setup.depth_m, DEPTH_M, "the chest is 0.35 to 0.6 m deep"],
    [setup.body_kg, BODY_KG, "the cabinet weighs 10 to 60 kg"],
    [setup.child_kg, CHILD_KG, "the child weighs 0 to 30 kg"],
  ];
  for (const [value, [low, high], message] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(message);
  }
}

/** How far in front of the edge a child's weight counts, m. */
export const pullM = (reach: number, child: Child) => (child === "climbs" ? CLIMB_SHARE * reach + CLIMB_MORE_M : reach);

/** What holds and what pulls with so many drawers open and no child, kg·m. */
function alone(setup: Setup, count: number): [number, number] {
  const drawer = DRAWER_KG + setup.clothes_kg;
  const middle = setup.depth_m / 2;
  const out = middle - setup.reach_m;
  const hold = setup.body_kg * middle + (DRAWERS - count) * drawer * middle + count * drawer * Math.max(0, out);
  return [hold, count * drawer * Math.max(0, -out)];
}

const COUNTS = Array.from({ length: DRAWERS + 1 }, (_, count) => count);

/** The page's numbers for one chest. */
export function figures(setup: Setup): ChestFigures {
  checkSetup(setup);
  const [hold, drawn] = alone(setup, setup.open);
  const child = setup.open > 0 ? setup.child_kg * pullM(setup.reach_m, setup.child) : 0;
  const left = Math.max(0, hold - drawn);
  const spare = hold - drawn - child;
  const tipsAt = COUNTS.find((count) => {
    const [back, forward] = alone(setup, count);
    return back < forward;
  });
  return {
    centre_m: (hold - drawn) / (setup.body_kg + DRAWERS * (DRAWER_KG + setup.clothes_kg)),
    hold_nm: GRAVITY * hold,
    pull_nm: GRAVITY * (drawn + child),
    child_nm: GRAVITY * child,
    spare_nm: GRAVITY * spare,
    still_kg: setup.open > 0 ? left / pullM(setup.reach_m, "still") : null,
    climbing_kg: setup.open > 0 ? left / pullM(setup.reach_m, "climbs") : null,
    tips_at: tipsAt ?? null,
    even: (DRAWERS * setup.depth_m) / (2 * setup.reach_m),
    clothes_l: setup.clothes_kg / CLOTHES_KG_L,
    strap_n: (GRAVITY * Math.max(0, -spare)) / STRAP_M,
  };
}

/** Hold less pull without a child for none to all drawers open, N·m: with the clothes, and with every drawer empty. */
export function ladder(setup: Setup): [number, number][] {
  checkSetup(setup);
  const spare = (chest: Setup, count: number) => {
    const [hold, pull] = alone(chest, count);
    return GRAVITY * (hold - pull);
  };
  return COUNTS.map((count) => [spare(setup, count), spare({ ...setup, clothes_kg: 0 }, count)]);
}
