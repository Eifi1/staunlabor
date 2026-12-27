/**
 * The track bends, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/magnetic_track.py` (the bend, the
 * plate, the slowing in the gas, both parts of the track, what it gives away, and a proton's reach on the same bend), held to it by
 * `simulate.test.ts`.
 *
 * Why here: the track follows the sliders at once. Not ported: the page's start, which it takes from the defaults. A change to
 * the model is made in Python first.
 */

export type Particle = "electron" | "muon" | "proton";
type Verdict = "twin" | "barely" | "reads" | "slows" | "stopped";
type Medium = "air" | "lead";
/** A place on the track, cm from the chamber's middle, and the droplets there. */
export type Point = [x: number, y: number, drops: number];

const BEND = 299.792458;
export const MASS_MEV: Record<Particle, number> = { electron: 0.51099895069, muon: 105.6583755, proton: 938.27208943 };
const BETHE_K = 0.307075;
const MEDIA: Record<Medium, readonly [number, number, number]> = {
  air: [0.49919, 85.7e-6, 1.205e-3],
  lead: [82 / 207.2, 823e-6, 11.35],
};
const AIR_LEAST = 2.187e-3;
const RADIATION_CM = 0.5612;
const CRITICAL_MINUS = 7.43;
const CRITICAL_PLUS = 7.16;

export const HALF_CM = 8.5;
export const MOMENTUM: readonly [number, number] = [35, 500];
export const FIELD_T: readonly [number, number] = [0.3, 2.4];
export const PLATE_MM: readonly [number, number] = [0, 20];
const SEEN = 1.1;

const AT_REST = 1e-3;
const STEP_SHARE = 0.02;
const STEP_CM = 0.1;
const STEP_TURN = 0.05;
const APART_CM = 0.05;

/** The engine's `Setup`. */
export interface Setup {
  particle: Particle;
  charge: number;
  from_below: boolean;
  momentum_mev: number;
  field_t: number;
  plate_mm: number;
}

/** The engine's `State`: a particle at one place. */
export interface State {
  momentum_mev: number;
  kinetic_mev: number;
  radius_cm: number;
  beta: number;
  drops: number;
}

/** The engine's `CurvedtrackFigures`. */
export interface CurvedtrackFigures {
  side: number;
  before: State;
  after: State | null;
  lost_mev: number;
  verdict: Verdict;
  proton_range_cm: number;
  before_cm: Point[];
  after_cm: Point[];
  end: string;
}

const within = (value: number, [lo, hi]: readonly [number, number]) => value >= lo && value <= hi;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Object.hasOwn(MASS_MEV, s.particle)) throw new Error("the particle is an electron, a muon or a proton");
  if (s.charge !== -1 && s.charge !== 1) throw new Error("the charge is plus or minus one");
  if (!within(s.momentum_mev, MOMENTUM)) throw new Error("the momentum is 35 to 500 MeV/c");
  if (!within(s.field_t, FIELD_T)) throw new Error("the field is 0.3 to 2.4 T");
  if (!within(s.plate_mm, PLATE_MM)) throw new Error("the plate is 0 to 20 mm thick");
}

const kinetic = (mass: number, momentum: number) => momentum ** 2 / (Math.hypot(momentum, mass) + mass);
const momentumOf = (mass: number, energy: number) => Math.sqrt(energy * (energy + 2 * mass));

/** Everything the momentum gives away once the mass is known. */
export function stateOf(mass: number, momentum: number, fieldT: number): State {
  const beta = momentum / Math.hypot(momentum, mass);
  return {
    momentum_mev: momentum,
    kinetic_mev: kinetic(mass, momentum),
    radius_cm: (100 * momentum) / (BEND * fieldT),
    beta,
    drops: 1 / beta ** 2,
  };
}

/** What a heavy particle of unit charge loses, MeV/cm. */
function bethe(mass: number, energy: number, medium: Medium): number {
  const [share, excitation, density] = MEDIA[medium];
  const light = MASS_MEV.electron;
  const beta2 = Math.max(1 - 1 / (1 + energy / mass) ** 2, (Math.E * excitation) / (2 * light));
  const gamma = 1 / Math.sqrt(1 - beta2);
  const twice = 2 * light * beta2 * gamma ** 2;
  const most = twice / (1 + (2 * gamma * light) / mass + (light / mass) ** 2);
  return ((density * BETHE_K * share) / beta2) * (Math.log((twice * most) / excitation ** 2) / 2 - beta2);
}

const lossInGas = (particle: Particle) => (energy: number) =>
  particle === "electron" ? AIR_LEAST : bethe(MASS_MEV[particle], energy, "air");

/** A heavy particle's energy after a length of the medium, 0 if it stops, and how far it got. */
function slowed(mass: number, start: number, medium: Medium, lengthCm: number): [number, number] {
  let energy = start;
  let gone = 0;
  while (energy > AT_REST && gone < lengthCm) {
    const step = Math.min(lengthCm - gone, (STEP_SHARE * energy) / bethe(mass, energy, medium));
    const middle = energy - (bethe(mass, energy, medium) * step) / 2;
    energy -= bethe(mass, middle, medium) * step;
    gone += step;
  }
  return [energy > AT_REST ? energy : 0, gone];
}

/** The kinetic energy behind the plate, 0 if the plate stops the particle. */
function throughPlate(s: Setup): number {
  const mass = MASS_MEV[s.particle];
  const energy = kinetic(mass, s.momentum_mev);
  if (s.plate_mm === 0) return energy;
  if (s.particle !== "electron") return slowed(mass, energy, "lead", s.plate_mm / 10)[0];
  const critical = s.charge > 0 ? CRITICAL_PLUS : CRITICAL_MINUS;
  const left = (energy + mass + critical) * Math.exp(-s.plate_mm / 10 / RADIATION_CM) - critical - mass;
  return left > AT_REST ? left : 0;
}

/** Where the track bends to in the picture, the field into it: −1 left, 1 right. */
const sideOf = (s: Setup) => (s.from_below ? -s.charge : s.charge);

/** How much of a step from `(x, y)` stays inside, and what cuts it. */
function cutAt(x: number, y: number, toX: number, toY: number, face: number): [number, string] {
  const cuts: [number, string][] = [[1, ""]];
  if (toX > HALF_CM) cuts.push([(HALF_CM - x) / (toX - x), "wall"]);
  if (toY > HALF_CM) cuts.push([(HALF_CM - y) / (toY - y), "wall"]);
  if (toY < face) cuts.push([(y - face) / (y - toY), "plate"]);
  return cuts.reduce((least, cut) => (cut[0] < least[0] ? cut : least));
}

/** The track from the plate's middle onward, or back to where it came from: its points, its end, the energy there. */
function trace(s: Setup, start: number, onward: boolean): [Point[], string, number] {
  const mass = MASS_MEV[s.particle];
  const loss = lossInGas(s.particle);
  const at = (energy: number) => stateOf(mass, momentumOf(mass, energy), s.field_t);
  const way = onward ? 1 : -1;
  const face = s.plate_mm / 20;
  let [energy, x, y, angle, since] = [start, 0, face, 0, 0];
  const points: Point[] = [[x, y, at(energy).drops]];
  let end = "gas";
  while (energy > AT_REST) {
    const step = Math.min(STEP_CM, STEP_TURN * at(energy).radius_cm, (STEP_SHARE * energy) / loss(energy));
    const middle = energy - (way * loss(energy) * step) / 2;
    const turn = step / at(middle).radius_cm;
    const toX = x + step * Math.sin(angle + turn / 2);
    const toY = y + step * Math.cos(angle + turn / 2);
    const [share, met] = cutAt(x, y, toX, toY, face);
    x += share * (toX - x);
    y += share * (toY - y);
    angle += turn;
    energy = Math.max(0, energy - way * loss(middle) * step * share);
    since += step * share;
    if (met || energy <= AT_REST || since >= APART_CM) {
      points.push([x, y, at(Math.max(energy, AT_REST)).drops]);
      since = 0;
    }
    if (met) {
      end = met;
      break;
    }
  }
  const up = s.from_below ? way : -way;
  const side = sideOf(s);
  return [points.map(([px, py, drops]): Point => [side * px, up * py, drops]), end, energy];
}

/** What the track tells of the way it was flown: `first` and `last` are the momenta at its two ends. */
function verdictOf(s: Setup, before: State, after: State | null, first: number, last: number): Verdict {
  if (!after) return "stopped";
  if (before.momentum_mev >= SEEN * after.momentum_mev) return "reads";
  if (first >= SEEN * last) return "slows";
  return s.plate_mm > 0 ? "barely" : "twin";
}

/** Everything the page shows of one particle. */
export function figures(s: Setup): CurvedtrackFigures {
  checkSetup(s);
  const mass = MASS_MEV[s.particle];
  const before = stateOf(mass, s.momentum_mev, s.field_t);
  const left = throughPlate(s);
  const after = left > 0 ? stateOf(mass, momentumOf(mass, left), s.field_t) : null;
  const [back, , first] = trace(s, before.kinetic_mev, false);
  const [on, end, last] = after ? trace(s, left, true) : [[] as Point[], "plate", 0];
  const alike = kinetic(MASS_MEV.proton, (after ?? before).momentum_mev);
  return {
    side: sideOf(s),
    before,
    after,
    lost_mev: before.kinetic_mev - left,
    verdict: verdictOf(s, before, after, momentumOf(mass, first), momentumOf(mass, last)),
    proton_range_cm: slowed(MASS_MEV.proton, alike, "air", Infinity)[1],
    before_cm: back.reverse(),
    after_cm: on,
    end,
  };
}
