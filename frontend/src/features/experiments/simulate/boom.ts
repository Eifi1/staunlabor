/**
 * The bang that flies along, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/mach_cone.py` — the edge of the cone of sound behind a supersonic
 * aeroplane, bent by the cold air aloft, when it passes a place on the ground and how far to either side —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the cone travels over the ground before the reader's eyes while speed, height and air change
 * under the hand. A change to the model is made in Python first.
 */

export type Air = "standard" | "even";

export const GROUND_K = 288.15;
export const LAPSE_K_M = 0.0065;
export const TROPOPAUSE_M = 11_000.0;
export const GAMMA = 1.4;
export const GAS = 287.05287;
export const SLOW = 1 / (GAMMA * GAS);
export const LEAST_MACH = 0.8;
export const MOST_MACH = 3.0;
export const LEAST_HEIGHT_M = 3000.0;
export const MOST_HEIGHT_M = 20_000.0;
export const MOST_SHARE = 0.999;

/** The engine's `Flight`: the Mach number, the height, and the air's kind. */
export interface Flight {
  mach: number;
  height_m: number;
  air: Air;
}

/** The engine's `BoomFigures`; what a flight does not have is null. */
export interface BoomFigures {
  speed_m_s: number;
  sound_m_s: number;
  cone_deg: number | null;
  cutoff_mach: number;
  turn_m: number | null;
  delay_s: number | null;
  trail_m: number | null;
  sent_m: number | null;
  carpet_m: number | null;
}

function checkFlight(f: Flight): void {
  if (!(f.mach >= LEAST_MACH && f.mach <= MOST_MACH)) throw new RangeError("the aeroplane flies at Mach 0.8 to 3");
  if (!(f.height_m >= LEAST_HEIGHT_M && f.height_m <= MOST_HEIGHT_M))
    throw new RangeError("the aeroplane flies 3 to 20 km high");
  if (f.air !== "standard" && f.air !== "even") throw new RangeError("the air is standard or even");
}

const temperatureK = (air: Air, z: number) =>
  air === "even" ? GROUND_K : GROUND_K - LAPSE_K_M * Math.min(z, TROPOPAUSE_M);

const soundMS = (air: Air, z: number) => Math.sqrt(temperatureK(air, z) / SLOW);

const speedMS = (f: Flight) => f.mach * soundMS(f.air, f.height_m);

const cutoffMach = (f: Flight) => soundMS(f.air, 0) / soundMS(f.air, f.height_m);

const angle = (b: number, t: number) => Math.asin(Math.sqrt(Math.min(1, (b * t) / SLOW)));

/** The air between `z` and the aeroplane: the cooling part's temperatures at its foot and head, and how
 *  thick the part of one temperature is. */
function layers(f: Flight, z: number): [number, number, number] {
  if (f.air === "even") return [GROUND_K, GROUND_K, f.height_m - z];
  const level = f.height_m - Math.max(z, Math.min(f.height_m, TROPOPAUSE_M));
  return [temperatureK(f.air, z), temperatureK(f.air, f.height_m), level];
}

/** `∫√(1/c² − b)dz` from `z` to the aeroplane. */
function time(f: Flight, z: number, b: number): number {
  const [foot, head, level] = layers(f, z);
  const whole = (t: number) => {
    const a = angle(b, t);
    return (SLOW / Math.sqrt(b)) * (a + Math.sin(a) * Math.cos(a));
  };
  return (whole(foot) - whole(head)) / LAPSE_K_M + level * Math.sqrt(Math.max(0, SLOW / head - b));
}

/** `∫dz/√(1/c² − b)` from the ground to the aeroplane. */
function reach(f: Flight, b: number): number {
  const [foot, head, level] = layers(f, 0);
  const whole = (t: number) => {
    const a = angle(b, t);
    return (SLOW / b ** 1.5) * (a - Math.sin(a) * Math.cos(a));
  };
  const even = level > 0 ? level / Math.sqrt(SLOW / head - b) : 0;
  return (whole(foot) - whole(head)) / LAPSE_K_M + even;
}

/** Where the sound turns level: naught if it comes down, null if there is no cone. */
function turnM(f: Flight): number | null {
  checkFlight(f);
  if (f.mach <= 1) return null;
  return Math.max(0, (GROUND_K - speedMS(f) ** 2 * SLOW) / LAPSE_K_M);
}

/** How far behind the aeroplane the cone's edge is at the height `z`; null where there is none. */
export function trailM(f: Flight, z: number): number | null {
  const turn = turnM(f);
  if (!(z >= 0 && z <= f.height_m)) throw new RangeError("a height lies between the ground and the aeroplane");
  if (turn === null || z < turn) return null;
  const v = speedMS(f);
  return v * time(f, z, 1 / v ** 2);
}

/** Whether the bang comes down to the ground. */
const reaches = (f: Flight) => f.mach > Math.max(1, cutoffMach(f));

/** The lateral slowness of the last sound that comes down. */
const side = (f: Flight) => Math.sqrt(1 / soundMS(f.air, 0) ** 2 - 1 / speedMS(f) ** 2);

/** Where the cone meets the ground: how far beside the way, and how far behind the aeroplane. */
export function footprint(f: Flight, share: number): [number, number] {
  checkFlight(f);
  if (!reaches(f)) throw new RangeError("no bang reaches the ground");
  if (!(share >= 0 && share <= (f.air === "even" ? MOST_SHARE : 1))) {
    throw new RangeError("the share of the way to the edge is 0 to 1, in even air to 0.999");
  }
  const q = side(f) * Math.sin((share * Math.PI) / 2);
  const v = speedMS(f);
  const b = 1 / v ** 2 + q ** 2;
  const beside = q * reach(f, b);
  return [beside, v * (time(f, 0, b) + q * beside)];
}

/** When the bang is heard `placeM` along the way, if the aeroplane is over 0 at the time 0. */
export function heardS(f: Flight, placeM: number): number | null {
  const behind = reaches(f) ? trailM(f, 0) : null;
  return behind === null ? null : (placeM + behind) / speedMS(f);
}

export function figures(f: Flight): BoomFigures {
  checkFlight(f);
  const v = speedMS(f);
  const heard = reaches(f);
  const delay = heardS(f, 0);
  const b = 1 / v ** 2;
  return {
    speed_m_s: v,
    sound_m_s: soundMS(f.air, f.height_m),
    cone_deg: f.mach > 1 ? (Math.asin(1 / f.mach) * 180) / Math.PI : null,
    cutoff_mach: cutoffMach(f),
    turn_m: heard ? null : turnM(f),
    delay_s: delay,
    trail_m: delay === null ? null : v * delay,
    sent_m: heard ? reach(f, b) / v : null,
    carpet_m: heard && f.air === "standard" ? 2 * footprint(f, 1)[0] : null,
  };
}
