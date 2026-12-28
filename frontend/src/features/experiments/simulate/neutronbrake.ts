/**
 * The neutron's brake, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/neutron_moderation.py` — a
 * fast neutron bouncing off nuclei at rest, by chance or aimed, down to the energy of a warm room, and the page's figures — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the reader picks the nucleus, aims and draws anew, and the drawing follows at once. Every hit is a closed form. A change
 * to the model is made in Python first.
 */

export type Nucleus = "hydrogen" | "deuterium" | "carbon" | "oxygen" | "lead";
export type Way = "chance" | "aimed";

/** The engine's `NUCLEI`, by mass, the neutron's being 1, in the order the page offers them. */
export const NUCLEI: Readonly<Record<Nucleus, number>> = {
  hydrogen: 1,
  deuterium: 2,
  carbon: 12,
  oxygen: 16,
  lead: 207,
};
export const START_EV = 2e6;
export const THERMAL_EV = 0.025;
const REST_EV = 939.56542052e6;
const LIGHT_KM_S = 299792.458;
export const OFFSET = [0, 0.9] as const;
export const MOST_SEED = 0xffffffff;
const MOST_HITS = 6000;
const STEP = 0x6d2b79f5;

/** The engine's `Setup`: the nuclei, how they are hit, the aim where it is one, the draw, and how many hits are done. */
export interface Setup {
  nucleus: Nucleus;
  way: Way;
  offset: number;
  seed: number;
  hits: number;
}

/** The engine's `Bounce`, the neutron having come with speed 1 along x. */
interface Bounce {
  neutron: readonly [number, number];
  nucleus: readonly [number, number];
  kept: number;
}

/** The engine's `NeutronFigures`. */
export interface NeutronFigures {
  hits: number;
  total: number;
  state: "start" | "flying" | "thermal" | "stopped";
  energy_ev: number;
  speed_km_s: number;
  most_loss: number;
  mean_loss: number;
  decrement: number;
  usual_hits: number;
  mean_hits: number;
}

const whole = (v: number, most: number) => Number.isInteger(v) && v >= 0 && v <= most;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Object.hasOwn(NUCLEI, s.nucleus)) throw new Error(`no such nucleus: ${s.nucleus}`);
  if (s.way !== "chance" && s.way !== "aimed") throw new Error("the hits come by chance or aimed");
  if (!(s.offset >= OFFSET[0] && s.offset <= OFFSET[1])) throw new Error("an aimed hit is 0 to 0.9 off the middle");
  if (!whole(s.seed, MOST_SEED)) throw new Error("the seed is a whole number from 0 to 4294967295");
  if (!whole(s.hits, MOST_HITS)) throw new Error("the hits are a whole number from 0 to 6000");
}

/** Mulberry32's draw `index` (from 0) from `seed`, in `[0, 1)`. */
function draw(seed: number, index: number): number {
  const state = (seed + (index + 1) * STEP) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** What a hit in the middle takes, `4A/(A + 1)²`. */
export function mostLoss(mass: number): number {
  if (!(Number.isFinite(mass) && mass > 0)) throw new Error("a mass is above naught");
  return (4 * mass) / (mass + 1) ** 2;
}

/** One hit, `offset` off the middle: the push goes along the line between the two centres. */
export function bounce(mass: number, offset: number): Bounce {
  if (!(offset >= 0 && offset <= 1)) throw new Error("a hit is 0 to 1 off the middle");
  const along = Math.sqrt(1 - offset * offset);
  const push = (2 * along) / (mass + 1);
  return {
    neutron: [1 - mass * push * along, 0 - mass * push * offset],
    nucleus: [push * along, push * offset],
    kept: 1 - mostLoss(mass) * (1 - offset * offset),
  };
}

/** How far off the middle hit `index` (from 0) is: aimed, or anywhere on the nucleus's disc alike. */
export function offsetOf(setup: Setup, index: number): number {
  return setup.way === "aimed" ? setup.offset : Math.sqrt(draw(setup.seed, index));
}

/** The neutron's energy, eV, at the start and after every hit, down to the first at 0.025 eV or below. */
export function journey(setup: Setup): number[] {
  checkSetup(setup);
  const loss = mostLoss(NUCLEI[setup.nucleus]);
  const energies = [START_EV];
  let energy = START_EV;
  while (energy > THERMAL_EV && energies.length <= MOST_HITS) {
    energy *= 1 - loss * (1 - offsetOf(setup, energies.length - 1) ** 2);
    energies.push(energy);
  }
  return energies;
}

/** The means of `ln(E/E')` and of its square over a hit. */
function moments(mass: number): readonly [number, number] {
  const alpha = ((mass - 1) / (mass + 1)) ** 2;
  if (alpha === 0) return [1, 2];
  const log = Math.log(alpha);
  const share = alpha / mostLoss(mass);
  return [1 + share * log, 2 + share * (2 * log - log * log)];
}

/** The page's numbers for `setup` on its `journey`; more hits than it has count as all of them. */
export function figures(setup: Setup, energies: readonly number[]): NeutronFigures {
  checkSetup(setup);
  const mass = NUCLEI[setup.nucleus];
  const total = energies.length - 1;
  const hits = Math.min(setup.hits, total);
  const energy = energies[hits];
  const end = energy > 0 ? "thermal" : "stopped";
  const under = hits < total ? "flying" : end;
  const [decrement, square] = moments(mass);
  const usual = Math.log(START_EV / THERMAL_EV) / decrement;
  return {
    hits,
    total,
    state: hits === 0 ? "start" : under,
    energy_ev: energy,
    speed_km_s: LIGHT_KM_S * Math.sqrt((2 * energy) / REST_EV),
    most_loss: mostLoss(mass),
    mean_loss: mostLoss(mass) / 2,
    decrement,
    usual_hits: usual,
    mean_hits: usual + square / (2 * decrement * decrement),
  };
}
