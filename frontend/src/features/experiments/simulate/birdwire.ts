/**
 * The bird on the wire, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/bird_on_wire.py`, held to it by `simulate.test.ts`: the voltage between the feet
 * over a few centimetres of conductor, the currents through the bird, and what a second contact puts across it.
 *
 * Why here: the drawing and the bars follow the sliders at once. Closed forms, no time loop. A change to the model is made
 * in Python first.
 */

export type Wire = "thin" | "middle" | "thick";
export type Touch = "wire" | "earth" | "other";

/** Ohms per 1000 feet, the amperes they may carry, inches across. */
export const WIRES: Record<Wire, readonly [number, number, number]> = {
  thin: [0.337, 185.0, 0.316],
  middle: [0.116, 365.0, 0.563],
  thick: [0.0262, 910.0, 1.108],
};
const KFT_M = 304.8;
const INCH_MM = 25.4;

export const TOUCHES: readonly Touch[] = ["wire", "earth", "other"];
export const FEET_CM: readonly [number, number] = [1.0, 30.0];
export const LINE_KV: readonly [number, number] = [0.4, 380.0];
export const BIRD_KOHM: readonly [number, number] = [0.8, 100.0];
export const BREATH_A = 0.0063;
export const CRAMP_A = 0.009;
const GRID_HZ = 50.0;
const BIRD_RADIUS_M = 0.1;
const EPS0 = 8.8541878128e-12;
export const BATTERY_V = 1.5;

/** The engine's `Perch`. */
export interface Perch {
  wire: Wire;
  current_a: number;
  feet_cm: number;
  line_kv: number;
  bird_kohm: number;
  touch: Touch;
}

/** The engine's `PerchFigures`. */
export interface PerchFigures {
  wire_mm: number;
  ohm_m: number;
  between_ohm: number;
  feet_v: number;
  feet_a: number;
  battery_m: number | null;
  earth_v: number;
  charge_a: number;
  other_v: number;
  earth_a: number;
  other_a: number;
  bird_a: number;
  level: "calm" | "breath" | "cramp";
}

/** The engine's `Perch.__post_init__`: the same bounds, the same refusals. */
function checkPerch(p: Perch): void {
  if (!(p.wire in WIRES)) throw new Error("the conductor is thin, middle or thick");
  if (!TOUCHES.includes(p.touch)) throw new Error("the bird touches its wire alone, the earth or the other wire");
  const most = WIRES[p.wire][1];
  if (!(p.current_a >= 0 && p.current_a <= most)) throw new Error(`this conductor carries 0 to ${most} A`);
  const bounded: [number, readonly [number, number], string][] = [
    [p.feet_cm, FEET_CM, "cm between the feet"],
    [p.line_kv, LINE_KV, "kV between the conductors"],
    [p.bird_kohm, BIRD_KOHM, "kilohms of the bird"],
  ];
  for (const [value, [low, high], what] of bounded) {
    if (!(value >= low && value <= high)) throw new Error(`${low} to ${high} ${what}`);
  }
}

export function figures(p: Perch): PerchFigures {
  checkPerch(p);
  const [perKft, , inches] = WIRES[p.wire];
  const ohmM = perKft / KFT_M;
  const between = (ohmM * p.feet_cm) / 100;
  const bird = p.bird_kohm * 1000;
  const feetV = (p.current_a * between * bird) / (between + bird);
  const lineV = p.line_kv * 1000;
  const earthV = lineV / Math.sqrt(3);
  const chargeA = 2 * Math.PI * GRID_HZ * 4 * Math.PI * EPS0 * BIRD_RADIUS_M * earthV;
  const currents: Record<Touch, number> = {
    wire: Math.max(chargeA, feetV / bird),
    earth: earthV / bird,
    other: lineV / bird,
  };
  const birdA = currents[p.touch];
  return {
    wire_mm: inches * INCH_MM,
    ohm_m: ohmM,
    between_ohm: between,
    feet_v: feetV,
    feet_a: feetV / bird,
    battery_m: p.current_a > 0 ? BATTERY_V / (p.current_a * ohmM) : null,
    earth_v: earthV,
    charge_a: chargeA,
    other_v: lineV,
    earth_a: currents.earth,
    other_a: currents.other,
    bird_a: birdA,
    level: birdA >= CRAMP_A ? "cramp" : birdA >= BREATH_A ? "breath" : "calm",
  };
}
