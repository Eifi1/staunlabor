/**
 * Looking keeps it still, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/quantum_zeno.py` — the shares after every look, the run at any
 * moment, the hundred atoms drawn from a seed (Mulberry32) and Itano's measured table — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the arrows turn at sixty frames a second, and a slider changes the whole run at once. The
 * generator works on 32-bit integers, so a seed gives the same atoms here as in the engine. The page's
 * start comes with the defaults. A change to the model is made in Python first.
 */

export const FIELD_MS = 256;
export const PULSE_MS = 2.4;
const EARLY_MS = 1.3;
const PUMP_MS = 1000;

export type Kind = "instant" | "pulse";
export const KINDS: readonly Kind[] = ["instant", "pulse"];
export const LOOKS: readonly [number, number] = [1, 64];
export const TURN_DEG: readonly [number, number] = [0, 360];
export const ATOMS = 100;

/** Table I: the number of looks, the paper's own calculation, what was observed. */
export const MEASURED: readonly (readonly [looks: number, predicted: number, observed: number])[] = [
  [1, 0.995, 0.995],
  [2, 0.497, 0.5],
  [4, 0.351, 0.335],
  [8, 0.201, 0.194],
  [16, 0.095, 0.103],
  [32, 0.034, 0.013],
  [64, 0.006, -0.006],
];
export const UNCERTAINTY = 0.02;

/** The engine's `Setup`. */
export interface Setup {
  looks: number;
  turn_deg: number;
  kind: Kind;
}

/** The engine's `Figures`. */
export interface ZenoFigures {
  turned: number;
  never: number;
  gap_ms: number;
  tilt_deg: number;
  chance: number;
  end_ms: number;
}

/** The engine's `Moment`. */
export interface Moment {
  looks: number;
  tilt_deg: number;
  share: number;
}

/** The same refusals as the engine's `Setup`. */
function check({ looks, turn_deg, kind }: Setup): void {
  if (!(Number.isInteger(looks) && looks >= LOOKS[0] && looks <= LOOKS[1]))
    throw new Error(`the looks are a whole number from ${LOOKS[0]} to ${LOOKS[1]}`);
  if (!(turn_deg >= TURN_DEG[0] && turn_deg <= TURN_DEG[1]))
    throw new Error(`the turn is ${TURN_DEG[0]} to ${TURN_DEG[1]} degrees`);
  if (!KINDS.includes(kind)) throw new Error(`a look is one of ${KINDS.join(", ")}`);
}

const lookMs = (setup: Setup): readonly [number, number] => (setup.kind === "pulse" ? [PULSE_MS, EARLY_MS] : [0, 0]);
const tiltDeg = (setup: Setup, ms: number) => (setup.turn_deg * ms) / FIELD_MS;

/** sin²(θ/2): the chance that a look at the tilt θ finds the other level. */
export function chance(tilt: number): number {
  return Math.sin((tilt * (Math.PI / 180)) / 2) ** 2;
}

function mixed(share: number, tilt: number): number {
  const p = chance(tilt);
  return share * (1 - p) + (1 - share) * p;
}

const begins = (setup: Setup, look: number) => (look * FIELD_MS) / setup.looks - lookMs(setup)[1];
const gap = (setup: Setup, look: number) =>
  begins(setup, look) - (look > 1 ? begins(setup, look - 1) + lookMs(setup)[0] : 0);

/** The share in level 2 after each look, the start (none) first. */
function afterLooks(setup: Setup): number[] {
  check(setup);
  const kept = Math.exp(-lookMs(setup)[0] / PUMP_MS);
  const shares = [0];
  for (let look = 1; look <= setup.looks; look++)
    shares.push(kept * mixed(shares[look - 1], tiltDeg(setup, gap(setup, look))));
  return shares;
}

export function figures(setup: Setup): ZenoFigures {
  const turned = afterLooks(setup)[setup.looks];
  const last = gap(setup, setup.looks);
  const tilt = tiltDeg(setup, last);
  let never = 1;
  for (let look = 1; look <= setup.looks; look++) never *= 1 - chance(tiltDeg(setup, gap(setup, look)));
  return {
    turned,
    never,
    gap_ms: last,
    tilt_deg: tilt,
    chance: chance(tilt),
    end_ms: begins(setup, setup.looks) + lookMs(setup)[0],
  };
}

/** The run `ms` after the field came on; after the end, its end. */
export function moment(setup: Setup, ms: number): Moment {
  if (!(ms >= 0)) throw new Error("the time is naught or more");
  const before = afterLooks(setup);
  const long = lookMs(setup)[0];
  let looks = 0;
  while (looks < setup.looks && begins(setup, looks + 1) <= ms) looks++;
  if (looks === 0) {
    const tilt = tiltDeg(setup, ms);
    return { looks, tilt_deg: tilt, share: chance(tilt) };
  }
  const since = ms - begins(setup, looks);
  if (since < long) {
    const found = mixed(before[looks - 1], tiltDeg(setup, gap(setup, looks)));
    return { looks, tilt_deg: 0, share: found * Math.exp(-since / PUMP_MS) };
  }
  const tilt = looks === setup.looks ? 0 : tiltDeg(setup, since - long);
  return { looks, tilt_deg: tilt, share: mixed(before[looks], tilt) };
}

/** Mulberry32 from `seed`: a draw in [0, 1) per call. */
function uniforms(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** For each of the hundred atoms whether it is in level 2 after each look, the start (none) first. */
export function found(setup: Setup, seed: number): boolean[][] {
  check(setup);
  if (!(seed >= 0)) throw new Error("the seed is naught or more");
  const kept = Math.exp(-lookMs(setup)[0] / PUMP_MS);
  const chances = Array.from({ length: setup.looks }, (_, k) => chance(tiltDeg(setup, gap(setup, k + 1))));
  return Array.from({ length: ATOMS }, (_, atom) => {
    const draw = uniforms(seed * ATOMS + atom);
    const states = [false];
    for (const p of chances) {
      const other = draw() < p;
      // Drawn for every look, so that an atom's draws keep their places.
      const stays = draw() < kept;
      states.push(states[states.length - 1] !== other && stays);
    }
    return states;
  });
}
