/**
 * The stone dome, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/masonry_dome.py` —
 * the forces in a ring, round it and outwards, where the rings change from pressed to pulled, and what
 * iron would have to hold — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the stones change colour and crack at once. A change to the model is made
 * in Python first.
 */

const G0 = 9.80665;
export const RADIUS_M: [number, number] = [6.0, 30.0];
export const FOOT_DEG: [number, number] = [20.0, 90.0];
export const HOLE_DEG: [number, number] = [0.0, 60.0];
export const LEAST_SPAN_DEG = 10.0;
export const THICK_M: [number, number] = [0.1, 2.0];
export const DENSITY: [number, number] = [1000.0, 3000.0];
const HALVINGS = 60;

/** The engine's `Dome`: the radius, the foot and the hole's edge as angles from the crown, the thickness at both, the
 *  density. */
export interface Dome {
  radius_m: number;
  foot_deg: number;
  hole_deg: number;
  top_m: number;
  base_m: number;
  density: number;
}

/** The engine's `Forces`: at one ring, a pull positive. */
export interface Forces {
  thick_m: number;
  hoop_kpa: number;
  hoop_kn_m: number;
  outward_kn: number;
}

/** The engine's `Figures`. */
export interface Figures {
  change_deg: number | null;
  top_kpa: number;
  foot_kpa: number;
  foot_kn: number;
  iron_kn: number;
  iron_t: number;
  weight_t: number;
}

const radians = (deg: number) => (deg * Math.PI) / 180;

/** The engine's `Dome.__post_init__`: the same bounds, the same refusals. */
function checkDome(d: Dome): void {
  const bounds: [number, [number, number], string][] = [
    [d.radius_m, RADIUS_M, "the radius is 6 to 30 m"],
    [d.foot_deg, FOOT_DEG, "the foot is 20 to 90 degrees from the crown"],
    [d.hole_deg, HOLE_DEG, "the hole's edge is 0 to 60 degrees from the crown"],
    [d.top_m, THICK_M, "the thickness is 0.1 to 2 m"],
    [d.base_m, THICK_M, "the thickness is 0.1 to 2 m"],
    [d.density, DENSITY, "the density is 1000 to 3000 kg/m³"],
  ];
  for (const [value, [low, high], words] of bounds) if (!(low <= value && value <= high)) throw new Error(words);
  if (d.foot_deg - d.hole_deg < LEAST_SPAN_DEG) throw new Error("the foot is at least 10 degrees below the hole");
}

/** The thickness at `phi` and the integral of t·sin from the hole to there, m. */
function above(dome: Dome, phi: number): [number, number] {
  const edge = radians(dome.hole_deg);
  const slope = (dome.base_m - dome.top_m) / (radians(dome.foot_deg) - edge);
  const thick = dome.top_m + slope * (phi - edge);
  return [thick, dome.top_m * Math.cos(edge) - thick * Math.cos(phi) + slope * (Math.sin(phi) - Math.sin(edge))];
}

/** The forces in the ring `deg` from the crown. */
export function forces(dome: Dome, deg: number): Forces {
  checkDome(dome);
  if (!(dome.hole_deg <= deg && deg <= dome.foot_deg)) throw new Error("the ring lies between the hole and the foot");
  const phi = radians(deg);
  const [thick, carried] = above(dome, phi);
  const push = deg === 0 ? thick / 2 : carried / Math.sin(phi) ** 2;
  const unit = (dome.density * G0 * dome.radius_m) / 1000;
  const hoop = push - thick * Math.cos(phi);
  return {
    thick_m: thick,
    hoop_kpa: (unit * hoop) / thick,
    hoop_kn_m: unit * hoop,
    outward_kn: unit * push * Math.cos(phi) * dome.radius_m * Math.sin(phi),
  };
}

/** The ring neither pressed nor pulled, or null where every ring is pressed. */
function changeDeg(dome: Dome): number | null {
  if (forces(dome, dome.foot_deg).hoop_kpa <= 0) return null;
  let low = dome.hole_deg;
  let high = dome.foot_deg;
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = (low + high) / 2;
    if (forces(dome, middle).hoop_kpa > 0) high = middle;
    else low = middle;
  }
  return (low + high) / 2;
}

/** What the page's readouts say of the dome. */
export function figures(dome: Dome): Figures {
  const change = changeDeg(dome);
  const foot = forces(dome, dome.foot_deg);
  const iron = change === null ? foot.outward_kn : forces(dome, change).outward_kn;
  const [, whole] = above(dome, radians(dome.foot_deg));
  return {
    change_deg: change,
    top_kpa: forces(dome, dome.hole_deg).hoop_kpa,
    foot_kpa: foot.hoop_kpa,
    foot_kn: foot.outward_kn,
    iron_kn: iron,
    iron_t: iron / G0,
    weight_t: (2 * Math.PI * dome.density * dome.radius_m ** 2 * whole) / 1000,
  };
}
