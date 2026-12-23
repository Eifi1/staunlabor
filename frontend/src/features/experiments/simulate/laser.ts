/**
 * Light that makes light, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/laser_threshold.py` — what the mirror
 * asks of the atoms, the steady state of the rate equations, the share of the
 * light that was called, a lamp's and a real laser's photons, and the box of dice,
 * step by step — held to it by `simulate.test.ts`.
 *
 * Why here: the box answers the pump and the mirror at 60 frames a second. The
 * generator works on 32-bit integers, so a seed gives the engine's box, photon by
 * photon. Not ported: the averages over a run, which only the checks and tests need.
 * A change to the model is made in Python first.
 */

/** The box: columns along the axis, atoms in each, and all of them. */
export const COLUMNS = 24;
export const ROWS = 5;
export const ATOMS = COLUMNS * ROWS;
const CALL = 0.01;
const TRIPS = 3;
/** Steps of a round trip of the light, and of an excited atom's lifetime. */
export const TRIP_STEPS = 2 * COLUMNS;
export const LIFE_STEPS = TRIP_STEPS * TRIPS;
/** Of the atoms' own flashes, the share that goes along the axis. */
export const SHARE = 2 * CALL * TRIPS;

/** The page's right-hand mirrors, and its weak and strong pump. */
export const MIRRORS = { glass: 0.04, half: 0.5, good: 0.8 } as const;
export const WEAK = 0.1;
export const STRONG = 1.0;
const MOST_PUMP = 3.0;
const LEAST_MIRROR = 0.01;
const MOST_MIRROR = 0.95;

/** An ordinary laser's share. */
export const USUAL_SHARE = 1e-7;

const PLANCK_J_S = 6.62607015e-34;
const LIGHT_M_S = 299_792_458.0;
const BOLTZMANN_J_K = 1.380649e-23;
/** The helium-neon laser's red, nm, and a lamp's filament, K. */
export const RED_NM = 632.8;
export const LAMP_K = 2800.0;

/** The engine's `Laser`: lifts of a resting atom a lifetime, and the share the right-hand mirror throws back. */
export interface Laser {
  pump: number;
  mirror: number;
}

/** The engine's `LaserFigures`. */
export interface LaserFigures {
  threshold_atoms: number;
  threshold_pump: number | null;
  lasing: boolean;
  excited: number;
  photons: number;
  called_share: number;
  beam: number;
  sideways: number;
}

/** The engine's `Box`: the box after a step, and what happened in it. */
export interface Box {
  state: number;
  up: readonly boolean[];
  /** Each photon's place on the round trip and the row it is drawn in. */
  light: readonly (readonly [number, number])[];
  /** This step's flashes to the side: the atom, and where to, 0 to 1 of a turn. */
  flashes: readonly (readonly [number, number])[];
  called: number;
  own: number;
  /** The photons that left through the right-hand mirror, each by its row. */
  out: readonly number[];
}

/** The engine's `Laser.__post_init__`: the same bounds, the same refusals. */
function checkLaser(laser: Laser): void {
  if (!(laser.pump >= 0 && laser.pump <= MOST_PUMP)) {
    throw new Error(`the pump lifts an atom naught to ${MOST_PUMP} times a lifetime`);
  }
  if (!(laser.mirror >= LEAST_MIRROR && laser.mirror <= MOST_MIRROR)) {
    throw new Error(`the mirror throws back ${LEAST_MIRROR} to ${MOST_MIRROR} of the light`);
  }
}

function loss(laser: Laser): number {
  return -TRIPS * Math.log(laser.mirror);
}

function thresholdAtoms(laser: Laser): number {
  return -Math.log(laser.mirror) / (2 * CALL);
}

function thresholdPump(laser: Laser): number | null {
  const needed = thresholdAtoms(laser);
  return needed < ATOMS ? needed / (ATOMS - needed) : null;
}

/** The photons between the mirrors in the steady state: the quadratic's positive root. */
function photons(laser: Laser): number {
  const k = loss(laser);
  const lifted = SHARE * laser.pump * ATOMS;
  const a = k * SHARE;
  const half = (k * (laser.pump + 1) - lifted) / 2;
  const root = Math.sqrt(half * half + a * lifted);
  return half > 0 ? lifted / (half + root) : (root - half) / a;
}

/** Of the light in a mode that holds `count` photons, the share that was called. */
function calledShare(count: number): number {
  return count / (count + 1);
}

/** The photons in the mode `times` above the threshold, for a laser that never runs out of atoms. */
export function photonsOver(times: number, share: number): number {
  if (!(times >= 0 && Number.isFinite(times))) throw new Error("a pump is naught or more");
  if (!(share > 0 && share <= 1)) throw new Error("a share lies between 0 and 1");
  const over = times - 1;
  const root = Math.sqrt(over * over + 4 * share * times);
  return over < 0 ? (2 * times) / (root - over) : (over + root) / (2 * share);
}

/** The photons in one mode of a light in heat balance. */
export function lampPhotons(kelvin: number, nm: number): number {
  if (!(kelvin > 0 && nm > 0)) throw new Error("a lamp has a temperature and a wavelength");
  return 1 / Math.expm1((PLANCK_J_S * LIGHT_M_S) / (nm * 1e-9 * BOLTZMANN_J_K * kelvin));
}

export function figures(laser: Laser): LaserFigures {
  checkLaser(laser);
  const n = photons(laser);
  const up = (laser.pump * ATOMS) / (1 + laser.pump + SHARE * n);
  const at = thresholdPump(laser);
  return {
    threshold_atoms: thresholdAtoms(laser),
    threshold_pump: at,
    lasing: at !== null && laser.pump >= at,
    excited: up,
    photons: n,
    called_share: calledShare(n),
    beam: loss(laser) * n,
    sideways: (1 - SHARE) * up,
  };
}

/** The box before the pump runs: every atom at rest, no light. */
export function dark(seed: number): Box {
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff)) {
    throw new Error("a seed is a whole number from 0 to 2³² − 1");
  }
  return { state: seed, up: Array<boolean>(ATOMS).fill(false), light: [], flashes: [], called: 0, own: 0, out: [] };
}

/** Mulberry32 from `seed`: the next draw in [0, 1), and its state now. */
function mulberry(seed: number): { draw: () => number; state: () => number } {
  let state = seed >>> 0;
  return {
    draw: () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), state | 1);
      t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    state: () => state,
  };
}

/** Every atom's turn: a resting one may be lifted, an excited one may flash, along the axis or to the side. */
function pumped(up: boolean[], laser: Laser, draw: () => number) {
  const along: [number, number][] = [];
  const flashes: [number, number][] = [];
  for (let atom = 0; atom < up.length; atom++) {
    const chance = draw();
    if (!up[atom]) {
      up[atom] = chance < laser.pump / LIFE_STEPS;
    } else if (chance < 1 / LIFE_STEPS) {
      up[atom] = false;
      const column = Math.floor(atom / ROWS);
      const way = draw();
      if (way >= SHARE) flashes.push([atom, (way - SHARE) / (1 - SHARE)]);
      else along.push([way < SHARE / 2 ? column : TRIP_STEPS - 1 - column, atom % ROWS]);
    }
  }
  return { along, flashes };
}

/** Every photon passes the atoms of its column; each excited one it calls falls and sends a second the same way. */
function calls(up: boolean[], light: readonly (readonly [number, number])[], draw: () => number): [number, number][] {
  const twins: [number, number][] = [];
  for (const [place] of light) {
    const column = place < COLUMNS ? place : TRIP_STEPS - 1 - place;
    for (let row = 0; row < ROWS; row++) {
      const atom = column * ROWS + row;
      if (up[atom] && draw() < CALL) {
        up[atom] = false;
        twins.push([place, row]);
      }
    }
  }
  return twins;
}

/** One step of the box: the atoms' turn, the calls, then every photon a column on, the mirror at the right. */
export function step(box: Box, laser: Laser): Box {
  const { draw, state } = mulberry(box.state);
  const up = [...box.up];
  const { along, flashes } = pumped(up, laser, draw);
  const light = [...box.light, ...along];
  const twins = calls(up, light, draw);
  const kept: [number, number][] = [];
  const out: number[] = [];
  for (const [place, row] of [...light, ...twins]) {
    const on = (place + 1) % TRIP_STEPS;
    if (on === COLUMNS && draw() >= laser.mirror) out.push(row);
    else kept.push([on, row]);
  }
  return { state: state(), up, light: kept, flashes, called: twins.length, own: along.length, out };
}
