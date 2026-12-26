/**
 * Heavier than on Earth, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/lab_centrifuge.py` (the
 * pull, the cells' speed, the layers in the tube and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the layers move at 60 frames a second and the reader turns the rotor up while they do. A change to the model is made
 * in Python first.
 */

const GRAVITY_M_S2 = 9.80665;
export const TUBE_MM = 80;
const CELL_KG_M3 = 1095;
const PLASMA_KG_M3 = 1045;
const VISCOSITY_PA_S = 1.65e-3;
const CELL_UM3 = 90;
const SHAPE_DRAG = 1.111;
const CROWDING = 4.65;
const HALVINGS = 60;

/** The engine's `Setup`: turns a minute, the tube's middle from the axle, the cells' share of the blood, the cells in a clump. */
export interface Setup {
  rpm: number;
  radius_cm: number;
  haematocrit_pct: number;
  cells: number;
}

/** The settings' ends, as the engine's `BOUNDS`. */
export const BOUNDS: Record<keyof Setup, [number, number]> = {
  rpm: [0, 4500],
  radius_cm: [10, 20],
  haematocrit_pct: [36, 55],
  cells: [1, 20],
};

/** The engine's `CentrifugeFigures`. */
export interface CentrifugeFigures {
  rcf: number;
  pull: number;
  tilt_deg: number;
  alone_um_s: number;
  crowd_um_s: number;
  plasma_mm: number;
  half_s: number;
  rack_half_s: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  for (const name of Object.keys(BOUNDS) as (keyof Setup)[]) {
    const [low, high] = BOUNDS[name];
    if (!(low <= setup[name] && setup[name] <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
}

/** How fast a clump of `cells` sinks alone where everything weighs `pull` times as much as on Earth, mm/s. */
export function paceMmS(cells: number, pull: number): number {
  const radius = 1e-6 * Math.cbrt((3 * CELL_UM3 * cells) / (4 * Math.PI));
  const heavier = CELL_KG_M3 - PLASMA_KG_M3;
  return (((1000 * 2) / 9) * heavier * pull * GRAVITY_M_S2 * radius ** 2) / (VISCOSITY_PA_S * SHAPE_DRAG);
}

/** How fast the plane with this share of cells rises from the bottom, in the lone clump's speed. */
const rise = (share: number) => (1 - share) ** (CROWDING - 1) * ((CROWDING + 1) * share - 1);

/** The lone clump's path when the plasma's edge meets the plane with this share. */
const meetingMm = (share: number, cellsMm: number) => cellsMm / (CROWDING * share ** 2 * (1 - share) ** (CROWDING - 1));

/** The height of the plasma's lower edge over the bottom once a lone clump would have sunk `pathMm`. */
export function edgeMm(pathMm: number, haematocritPct: number): number {
  if (!(pathMm >= 0)) throw new Error("cells only sink");
  const start = haematocritPct / 100;
  const cellsMm = start * TUBE_MM;
  if (pathMm <= meetingMm(start, cellsMm)) return TUBE_MM - (1 - start) ** CROWDING * pathMm;
  let [low, high] = [start, 1];
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (middle < 1 && meetingMm(middle, cellsMm) < pathMm) low = middle;
    else high = middle;
  }
  return rise(low) * pathMm;
}

/** The cells' share of the volume at a height over the bottom. */
export function shareAt(heightMm: number, pathMm: number, haematocritPct: number): number {
  if (heightMm > edgeMm(pathMm, haematocritPct)) return 0;
  const start = haematocritPct / 100;
  if (heightMm >= rise(start) * pathMm) return start;
  let [low, high] = [start, 1];
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (rise(middle) * pathMm > heightMm) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** How much of the plasma stands clear above the cells, %. */
export const clearPct = (pathMm: number, haematocritPct: number) =>
  (100 * (TUBE_MM - edgeMm(pathMm, haematocritPct))) / (TUBE_MM * (1 - haematocritPct / 100));

/** The lone clump's path at which half of the plasma is clear. */
function halfPathMm(haematocritPct: number): number {
  const start = haematocritPct / 100;
  const cellsMm = start * TUBE_MM;
  const clear = (TUBE_MM * (1 - start)) / 2;
  const straight = clear / (1 - start) ** CROWDING;
  if (straight <= meetingMm(start, cellsMm)) return straight;
  const height = TUBE_MM - clear;
  const half = cellsMm * (CROWDING + 1);
  const share = (half + Math.sqrt(half ** 2 - 4 * CROWDING * height * cellsMm)) / (2 * CROWDING * height);
  return meetingMm(share, cellsMm);
}

/** The page's numbers for `setup`. */
export function figures(setup: Setup): CentrifugeFigures {
  checkSetup(setup);
  const turning = (2 * Math.PI * setup.rpm) / 60;
  const rcf = (turning ** 2 * setup.radius_cm) / 100 / GRAVITY_M_S2;
  const pull = Math.hypot(1, rcf);
  const alone = paceMmS(setup.cells, pull);
  const half = halfPathMm(setup.haematocrit_pct);
  const start = setup.haematocrit_pct / 100;
  return {
    rcf,
    pull,
    tilt_deg: (Math.atan(rcf) * 180) / Math.PI,
    alone_um_s: 1000 * alone,
    crowd_um_s: 1000 * alone * (1 - start) ** CROWDING,
    plasma_mm: TUBE_MM * (1 - start),
    half_s: half / alone,
    rack_half_s: half / paceMmS(setup.cells, 1),
  };
}
