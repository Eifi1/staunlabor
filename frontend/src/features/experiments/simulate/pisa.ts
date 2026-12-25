/**
 * The leaning tower of Pisa, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/leaning_tower.py` — the weight that turns the tower over, the ground that turns
 * it back, the lean at which the two are even — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the tower leans at once. A change to the model is made in Python first.
 */

const WEIGHT_MN = 141.8;
const CENTRE_M = 22.6;
export const FULL_M = 58.36;
export const HEIGHT_M: [number, number] = [20.0, 70.0];
export const WIDTH_M: [number, number] = [14.0, 30.0];
export const GROUND_MPA: [number, number] = [1.0, 10.0];
export const FLAW_DEG: [number, number] = [0.0, 2.0];
export const EASED_ARCSEC: [number, number] = [0.0, 3600.0];
const HALVINGS = 60;
/** The foundation's lean through the years, degrees to the south, as Burland and others deduced it. */
export const HISTORY: [number, number][] = [
  [1173.0, 0.0],
  [1272.0, -0.2],
  [1278.0, 0.6],
  [1360.0, 1.6],
  [1817.0, 4.9],
  [1990.0, 5.5],
  [2001.0, 5.0],
];

/** The engine's `Tower`: its height and its foundation's width, the ground's stiffness, how far out of plumb the ground
 *  alone would set it, and the turn back by soil taken out. */
export interface Tower {
  height_m: number;
  width_m: number;
  ground_mpa: number;
  flaw_deg: number;
  eased_arcsec: number;
}

/** The engine's `Figures`: null from `lean_deg` on where the tower falls. */
export interface Figures {
  outcome: "stands" | "ground" | "edge";
  weight_mn: number;
  safety: number;
  critical_m: number;
  edge_deg: number;
  lean_deg: number | null;
  now_deg: number | null;
  offset_m: number | null;
  room_m: number | null;
  moment_mnm: number | null;
  north_kpa: number | null;
  south_kpa: number | null;
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** The engine's `Tower.__post_init__`: the same bounds, the same refusals. */
function checkTower(tower: Tower): void {
  const bounds: [number, [number, number], string][] = [
    [tower.height_m, HEIGHT_M, "the tower is 20 to 70 m high"],
    [tower.width_m, WIDTH_M, "the foundation is 14 to 30 m wide"],
    [tower.ground_mpa, GROUND_MPA, "the ground's stiffness is 1 to 10 MPa"],
    [tower.flaw_deg, FLAW_DEG, "the ground alone sets the tower 0 to 2 degrees out of plumb"],
    [tower.eased_arcsec, EASED_ARCSEC, "the soil taken out turns it back by 0 to 3600 arc seconds"],
  ];
  for (const [value, [low, high], words] of bounds) if (!(low <= value && value <= high)) throw new Error(words);
}

/** The lean at which the tower comes to rest, rad; null if its centre passes the edge first. */
function restOf(tower: Tower, safety: number, edge: number): number | null {
  const flaw = radians(tower.flaw_deg);
  if (flaw === 0) return 0;
  if (safety * (edge - flaw) <= Math.sin(edge)) return null;
  let low = flaw;
  let high = edge;
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = (low + high) / 2;
    if (safety * (middle - flaw) > Math.sin(middle)) high = middle;
    else low = middle;
  }
  return (low + high) / 2;
}

/** What the page's readouts say of the tower. */
export function figures(tower: Tower): Figures {
  checkTower(tower);
  const part = tower.height_m / FULL_M;
  const weight = WEIGHT_MN * part;
  const centre = CENTRE_M * part;
  const whole = (tower.ground_mpa * tower.width_m ** 3) / 6 / (WEIGHT_MN * CENTRE_M);
  const safety = whole / part ** 2;
  const edge = Math.atan(tower.width_m / 2 / centre);
  const rest = safety > 1 ? restOf(tower, safety, edge) : null;
  const common = {
    weight_mn: weight,
    safety,
    critical_m: FULL_M * Math.sqrt(whole),
    edge_deg: degrees(edge),
  };
  if (rest === null)
    return {
      outcome: safety > 1 ? "edge" : "ground",
      ...common,
      lean_deg: null,
      now_deg: null,
      offset_m: null,
      room_m: null,
      moment_mnm: null,
      north_kpa: null,
      south_kpa: null,
    };
  const lean = degrees(rest);
  const now = Math.max(0, lean - tower.eased_arcsec / 3600);
  const offset = centre * Math.sin(radians(now));
  const mean = (1000 * weight) / ((Math.PI * tower.width_m ** 2) / 4);
  const uneven = (8 * offset) / tower.width_m;
  return {
    outcome: "stands",
    ...common,
    lean_deg: lean,
    now_deg: now,
    offset_m: offset,
    room_m: (tower.width_m / 2) * Math.cos(radians(now)),
    moment_mnm: weight * offset,
    north_kpa: uneven <= 1 ? mean * (1 - uneven) : null,
    south_kpa: uneven <= 1 ? mean * (1 + uneven) : null,
  };
}
