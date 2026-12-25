/**
 * Light from the wheel, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/bicycle_dynamo.py` — the hub dynamo's
 * steady alternating current through coil, copper, iron and lamp, what the
 * lamp gets and what the rider gives — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing and the chart ask for dozens of speeds at once while
 * a slider moves. Closed forms, no time loop. A change to the model is made in
 * Python first.
 */

const SOURCE_VS = 0.0861;
export const COIL_MH = 107.6;
const IRON_OHM = 76.581;
const COPPER_OHM = 7.3633;
export const POLES = 28;
export const RADIUS_M = 0.318;
export const SPEEDS_KM_H: readonly [number, number] = [0, 50];
export const LOADS_OHM: readonly [number, number] = [0, 60];
export const COILS_MH: readonly [number, number] = [0, 200];

/** The engine's `Ride`: the speed, the resistance of the lamps, the inductance of the coil. */
export interface Ride {
  speed_km_h: number;
  load_ohm: number;
  coil_mh: number;
}

/** The engine's `DynamoFigures`. */
export interface DynamoFigures {
  hz: number;
  source_v: number;
  reactance_ohm: number;
  impedance_ohm: number;
  coil_a: number;
  lamp_v: number;
  lamp_a: number;
  lamp_w: number;
  limit_v: number | null;
  bare_v: number;
  open_v: number;
  taken_w: number;
  copper_w: number;
  iron_w: number;
  share: number;
  brake_n: number;
  torque_nm: number;
}

function check(ride: Ride): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the speed, km/h,", ride.speed_km_h, SPEEDS_KM_H],
    ["the lamps' resistance, ohms,", ride.load_ohm, LOADS_OHM],
    ["the coil's inductance, mH,", ride.coil_mh, COILS_MH],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new RangeError(`${name} is ${low} to ${high}`);
    }
  }
}

/** The engine's `figures`: everything the page shows of one steady ride. */
export function figures(ride: Ride): DynamoFigures {
  check(ride);
  const speed = ride.speed_km_h / 3.6;
  const coil = ride.coil_mh / 1000;
  const omega = ((speed / RADIUS_M) * POLES) / 2;
  const source = SOURCE_VS * omega;
  const reactance = omega * coil;
  const behind = COPPER_OHM + ride.load_ohm;
  // The iron beside copper and lamp in series.
  const resistance = (IRON_OHM * behind) / (IRON_OHM + behind);
  const impedance = Math.hypot(resistance, reactance);
  const current = source / impedance;
  const inner = current * resistance;
  const lamp = inner / behind;
  const taken = current * current * resistance;
  // The lamp's part of the voltage across the iron.
  const part = ride.load_ohm / behind;
  return {
    hz: omega / (2 * Math.PI),
    source_v: source,
    reactance_ohm: reactance,
    impedance_ohm: impedance,
    coil_a: current,
    lamp_v: lamp * ride.load_ohm,
    lamp_a: lamp,
    lamp_w: lamp * lamp * ride.load_ohm,
    limit_v: coil > 0 ? (SOURCE_VS / coil) * resistance * part : null,
    bare_v: source * part,
    open_v: (source * IRON_OHM) / Math.hypot(IRON_OHM, reactance),
    taken_w: taken,
    copper_w: lamp * lamp * COPPER_OHM,
    iron_w: (inner * inner) / IRON_OHM,
    share: (part * IRON_OHM) / (IRON_OHM + behind),
    brake_n: speed > 0 ? taken / speed : 0,
    torque_nm: speed > 0 ? (taken / speed) * RADIUS_M : 0,
  };
}
