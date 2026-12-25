/**
 * The tucked somersault in the browser: the port of the engine's `somersault_tuck.py` (the page `somersault`), held to
 * it by `simulate/cases` (`simulate.test.ts`).
 *
 * A diver of five straight pieces who folds up and opens out with an angular momentum that stays: the moment of inertia
 * at every stage of the fold, how far the body has turned, how the trunk swings towards the legs, and the page's
 * figures. What is assumed and what is left out is in the engine's docstring.
 */

type Pair = readonly [number, number];
export type PieceName = "trunk" | "thigh" | "shank" | "upper" | "fore";
export type Posture = "straight" | "pike" | "tuck";

/** The pieces, both sides together: mass in kg, length in m, centre of gravity and radius of gyration as shares. */
export const BODY: Record<PieceName, readonly [number, number, number, number]> = {
  trunk: [44.57, 0.487, 0.582, 0.506],
  thigh: [16.42, 0.465, 0.543, 0.24],
  shank: [10.6, 0.449, 0.564, 0.383],
  upper: [5.3, 0.304, 0.382, 0.348],
  fore: [4.24, 0.275, 0.627, 0.415],
};
/** How far hip, knee, shoulder and elbow are bent, degrees. */
export const POSTURES: Record<Posture, readonly [number, number, number, number]> = {
  straight: [0, 0, 180, 0],
  pike: [150, 0, 0, 150],
  tuck: [150, 150, 0, 150],
};
export const G_M_S2 = 9.81;
/** The speed upwards at take-off, m/s, when the diver begins to fold and how long a fold takes, s. */
export const UP_M_S = 1;
export const TUCK_AT_S = 0.1;
export const FOLD_S = 0.25;
/** Simpson's intervals through a fold. */
export const STEPS = 20;
/** The bounds: the angular momentum in kg·m²/s, the tower in m, when the diver opens in s. */
export const MOMENTA = [40, 125] as const;
export const HEIGHTS_M = [3, 10] as const;
export const OPENS_S = [0.35, 1.55] as const;

const TURN = 2 * Math.PI;
const NAMES: readonly PieceName[] = ["trunk", "thigh", "shank", "upper", "fore"];

/** What the visitor sets: the posture, the angular momentum, the tower's height and when the diver opens out. */
export interface Diver {
  posture: Posture;
  momentum: number;
  height_m: number;
  open_s: number;
}

/** One piece in the trunk's frame (forward, towards the head; the hip at the origin), and how it changes in a fold. */
export interface Piece {
  start: Pair;
  end: Pair;
  start_rate: Pair;
  end_rate: Pair;
  angle_rate: number;
}

/** One moment of the dive: the time in s, how far the body and the trunk have turned in rad, how far it is folded. */
export interface Moment {
  t_s: number;
  turned: number;
  folded: number;
  trunk: number;
}

/** The engine's `SomersaultFigures`. */
export interface SomersaultFigures {
  flight_s: number;
  straight_kg_m2: number;
  folded_kg_m2: number;
  straight_per_s: number;
  folded_per_s: number;
  turns: number;
  straight_turns: number;
  off_deg: number;
  opened: boolean;
  straight_j: number;
  work_j: number;
  late_deg: number;
  best_open_s: number | null;
  best_turns: number | null;
}

const outside = (value: number, [low, high]: readonly [number, number]) => !(value >= low && value <= high);

/** Throws on what the engine refuses. */
function checkDiver(d: Diver): void {
  if (!Object.hasOwn(POSTURES, d.posture)) throw new Error("a posture is straight, pike or tuck");
  if (outside(d.momentum, MOMENTA)) throw new Error("an angular momentum of 40 to 125 kg·m²/s");
  if (outside(d.height_m, HEIGHTS_M)) throw new Error("a tower of 3 to 10 metres");
  if (outside(d.open_s, OPENS_S)) throw new Error("the diver opens out 0.35 to 1.55 seconds after the take-off");
}

function piece(name: PieceName, start: Pair, startRate: Pair, angle: number, rate: number): Piece {
  const length = BODY[name][1];
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  return {
    start,
    end: [start[0] + length * sin, start[1] + length * cos],
    start_rate: startRate,
    end_rate: [startRate[0] + length * rate * cos, startRate[1] - length * rate * sin],
    angle_rate: rate,
  };
}

/** The body folded by a share of the way from stretched to `posture`, all joints alike. */
export function pieces(posture: Posture, folded: number): Record<PieceName, Piece> {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const [from, to] = [POSTURES.straight, POSTURES[posture]];
  const [hip, knee, shoulder, elbow] = from.map((a, i) => radians(a + (to[i] - a) * folded));
  const [dHip, dKnee, dShoulder, dElbow] = from.map((a, i) => radians(to[i] - a));
  const still: Pair = [0, 0];
  const trunk = piece("trunk", still, still, 0, 0);
  const thigh = piece("thigh", still, still, Math.PI - hip, -dHip);
  const shank = piece("shank", thigh.end, thigh.end_rate, Math.PI - hip + knee, dKnee - dHip);
  const upper = piece("upper", trunk.end, still, Math.PI - shoulder, -dShoulder);
  const fore = piece("fore", upper.end, upper.end_rate, Math.PI - shoulder - elbow, -dShoulder - dElbow);
  return { trunk, thigh, shank, upper, fore };
}

/** The whole body's centre of gravity in the trunk's frame. */
export function centre(body: Record<PieceName, Piece>): Pair {
  let [whole, x, z] = [0, 0, 0];
  for (const name of NAMES) {
    const [mass, , share] = BODY[name];
    const { start, end } = body[name];
    whole += mass;
    x += mass * (start[0] + share * (end[0] - start[0]));
    z += mass * (start[1] + share * (end[1] - start[1]));
  }
  return [x / whole, z / whole];
}

/** The moment of inertia about the centre of gravity, and the angular momentum of the pieces' own turning for each
 *  unit of folding, kg·m². */
function inertia(posture: Posture, folded: number): [number, number] {
  const body = pieces(posture, folded);
  const [cx, cz] = centre(body);
  let [whole, own] = [0, 0];
  for (const name of NAMES) {
    const [mass, length, share, gyration] = BODY[name];
    const p = body[name];
    const between = (a: Pair, b: Pair, i: 0 | 1) => a[i] + share * (b[i] - a[i]);
    const [x, z] = [between(p.start, p.end, 0) - cx, between(p.start, p.end, 1) - cz];
    const [vx, vz] = [between(p.start_rate, p.end_rate, 0), between(p.start_rate, p.end_rate, 1)];
    const local = mass * (gyration * length) ** 2;
    whole += local + mass * (x * x + z * z);
    own += local * p.angle_rate + mass * (z * vx - x * vz);
  }
  return [whole, own];
}

/** Simpson's rule over a width, `f` at the k-th of the steps. */
function simpson(f: (share: number) => number, width: number): number {
  let sum = 0;
  for (let k = 0; k <= STEPS; k++) sum += (k === 0 || k === STEPS ? 1 : k % 2 ? 4 : 2) * f(k / STEPS);
  return (width / (3 * STEPS)) * sum;
}

/** How far a fold is at the share `u` of its time, slow at both ends. */
const soft = (u: number) => u * u * (3 - 2 * u);

/** `∫ dt/I` over the first share `u` of a fold's time. */
const through = (posture: Posture, u: number) => simpson((share) => 1 / inertia(posture, soft(u * share))[0], u);

/** How far folding turns the trunk, rad, without any angular momentum. */
function trunkSwing(posture: Posture, folded: number): number {
  const along = (share: number) => {
    const [whole, own] = inertia(posture, folded * share);
    return own / whole;
  };
  return -simpson(along, folded);
}

/** Up at the take-off's speed and down by the tower's height, s. */
export function flightS(heightM: number): number {
  return (UP_M_S + Math.sqrt(UP_M_S ** 2 + 2 * G_M_S2 * heightM)) / G_M_S2;
}

const share01 = (value: number) => Math.min(1, Math.max(0, value));

/** Where the diver is `t` seconds after the take-off. */
export function moment(d: Diver, t: number): Moment {
  checkDiver(d);
  if (!(t >= 0 && t <= flightS(d.height_m) + 1e-9)) throw new Error("a moment of the flight");
  const folding = share01((t - TUCK_AT_S) / FOLD_S);
  const opening = share01((t - d.open_s) / FOLD_S);
  const stretched = Math.min(t, TUCK_AT_S) + Math.max(0, t - d.open_s - FOLD_S);
  const held = Math.max(0, Math.min(t, d.open_s) - TUCK_AT_S - FOLD_S);
  let seconds = stretched / inertia(d.posture, 0)[0] + held / inertia(d.posture, 1)[0];
  seconds += FOLD_S * through(d.posture, folding);
  // The way back: what is left of a whole fold once the rest of it is taken off.
  if (opening > 0) seconds += FOLD_S * (through(d.posture, 1) - through(d.posture, 1 - opening));
  const folded = opening > 0 ? soft(1 - opening) : soft(folding);
  const turned = d.momentum * seconds;
  return { t_s: t, turned, folded, trunk: turned + trunkSwing(d.posture, folded) };
}

/** When to open for the most somersaults that end head first and stretched, and how many. */
function bestOpening(d: Diver): [number, number] | null {
  if (d.posture === "straight") return null;
  const [straight, folded] = [inertia(d.posture, 0)[0], inertia(d.posture, 1)[0]];
  const gain = (d.momentum / TURN) * (1 / folded - 1 / straight);
  const first = TUCK_AT_S + FOLD_S;
  const room = flightS(d.height_m) - FOLD_S - first;
  const least = (d.momentum / TURN) * ((TUCK_AT_S + room) / straight + 2 * FOLD_S * through(d.posture, 1));
  const turns = Math.floor(least + gain * room - 0.5) + 0.5;
  return turns < least ? null : [first + (turns - least) / gain, turns];
}

/** The page's numbers for one dive. */
export function figures(d: Diver): SomersaultFigures {
  const flight = flightS(d.height_m);
  const turns = moment(d, flight).turned / TURN;
  const [straight, folded] = [inertia(d.posture, 0)[0], inertia(d.posture, 1)[0]];
  const best = bestOpening(d);
  const rate = d.momentum / TURN;
  return {
    flight_s: flight,
    straight_kg_m2: straight,
    folded_kg_m2: folded,
    straight_per_s: rate / straight,
    folded_per_s: rate / folded,
    turns,
    straight_turns: (rate / straight) * flight,
    off_deg: 360 * ((turns % 1) - 0.5),
    opened: d.posture === "straight" || d.open_s + FOLD_S <= flight,
    straight_j: d.momentum ** 2 / (2 * straight),
    work_j: (d.momentum ** 2 / 2) * (1 / folded - 1 / straight),
    late_deg: 3.6 * rate * (1 / folded - 1 / straight),
    best_open_s: best ? best[0] : null,
    best_turns: best ? best[1] : null,
  };
}
