/**
 * The cord that winds up, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/tether_winding.py`, held to it by `simulate.test.ts`: the cord left after a
 * time, how far it has turned, where each ball is and which way it moves, and the page's figures.
 *
 * Why here: both balls are drawn at every frame and answer the sliders at once. Closed forms, no time loop. Not ported:
 * the page's start, which comes with the defaults. A change to the model is made in Python first.
 */

export type Way = "tube" | "pole";

export const WAYS: readonly Way[] = ["tube", "pole"];
export const MASS_KG = [0.05, 1.0] as const;
export const CORD_M = [1.0, 3.0] as const;
export const POLE_M = [0.02, 0.1] as const;
export const SPEED_M_S = [2.0, 6.0] as const;
export const LEFT = [0.3, 0.9] as const;

/** The engine's `Setup`: the ball, the cord and the pole's radius, the speed at the start, the part of the cord left. */
export interface Setup {
  mass_kg: number;
  cord_m: number;
  pole_m: number;
  speed_m_s: number;
  left: number;
}

/** The engine's `Place`: the ball from above, the way it moves as a unit vector, and where its cord ends. */
export interface Place {
  x: number;
  y: number;
  along_x: number;
  along_y: number;
  foot_x: number;
  foot_y: number;
}

/** The engine's `Ball`. */
export interface Ball {
  speed_m_s: number;
  turns_s: number;
  turns: number;
  momentum: number;
  energy_j: number;
  pull_n: number;
}

/** The engine's `TetherballFigures`. */
export interface TetherballFigures {
  tube: Ball;
  pole: Ball;
  work_j: number;
  torque_n_m: number;
  end_s: number;
}

function between(value: number, [low, high]: readonly [number, number], says: string): void {
  if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(says);
}

/** The engine's bounds, which its `Setup` checks as it is made. */
function checkSetup(setup: Setup): void {
  between(setup.mass_kg, MASS_KG, "the ball weighs 0.05 to 1 kg");
  between(setup.cord_m, CORD_M, "the cord is 1 to 3 m long");
  between(setup.pole_m, POLE_M, "the pole's radius is 2 to 10 cm");
  between(setup.speed_m_s, SPEED_M_S, "the ball starts with 2 to 6 m/s");
  between(setup.left, LEFT, "0.3 to 0.9 of the cord is left at the end");
}

/** `(ℓ₀² − ℓ²)/(2·a·v₀)`: how long the pole takes to leave `left` of the cord. */
export function endS(setup: Setup): number {
  return (setup.cord_m ** 2 * (1 - setup.left ** 2)) / (2 * setup.pole_m * setup.speed_m_s);
}

/** `ℓ = √(ℓ₀² − 2·a·v₀·t)`: the cord left on both sides, held at the run's end. */
export function cordAt(setup: Setup, seconds: number): number {
  if (!(Number.isFinite(seconds) && seconds >= 0)) throw new Error("the time is naught or more");
  if (seconds >= endS(setup)) return setup.cord_m * setup.left;
  return Math.sqrt(setup.cord_m ** 2 - 2 * setup.pole_m * setup.speed_m_s * seconds);
}

/** How far the cord has turned, radians: `(ℓ₀ − ℓ)/a` round the pole, `(ℓ₀/a)·ln(ℓ₀/ℓ)` on the tube's spiral. */
function turned(setup: Setup, way: Way, cordM: number): number {
  if (!WAYS.includes(way)) throw new Error(`a cord is shortened one of ${WAYS.join(", ")}`);
  if (!(Number.isFinite(cordM) && cordM > 0 && cordM <= setup.cord_m)) {
    throw new Error("the cord left is more than naught and at most the whole");
  }
  if (way === "pole") return (setup.cord_m - cordM) / setup.pole_m;
  return (setup.cord_m / setup.pole_m) * Math.log(setup.cord_m / cordM);
}

/** The ball with `cordM` left, both cords pointing to the right at the start and turning to the left. */
export function place(setup: Setup, way: Way, cordM: number): Place {
  const angle = turned(setup, way, cordM);
  const [outX, outY] = [Math.cos(angle), Math.sin(angle)];
  // Round the pole the cord leaves its rim a quarter turn behind its own direction, and the ball moves across the cord.
  const foot = way === "pole" ? setup.pole_m : 0;
  const slant = way === "pole" ? 0 : setup.pole_m / setup.cord_m;
  const long = Math.hypot(1, slant);
  return {
    x: foot * outY + cordM * outX,
    y: -foot * outX + cordM * outY,
    along_x: (-outY - slant * outX) / long,
    along_y: (outX - slant * outY) / long,
    foot_x: foot * outY,
    foot_y: -foot * outX,
  };
}

/** The ball with `cordM` left: its speed kept (pole) or grown as `ℓ₀/ℓ` (tube), and what follows from it. */
function ball(setup: Setup, way: Way, cordM: number): Ball {
  const turns = turned(setup, way, cordM) / (2 * Math.PI);
  const speed = way === "pole" ? setup.speed_m_s : (setup.speed_m_s * setup.cord_m) / cordM;
  return {
    speed_m_s: speed,
    turns_s: speed / (2 * Math.PI * cordM),
    turns,
    momentum: setup.mass_kg * speed * cordM,
    energy_j: (setup.mass_kg * speed ** 2) / 2,
    pull_n: (setup.mass_kg * speed ** 2) / cordM,
  };
}

/** The page's numbers with `cordM` of either cord left. */
export function figures(setup: Setup, cordM: number): TetherballFigures {
  checkSetup(setup);
  const [tube, pole] = [ball(setup, "tube", cordM), ball(setup, "pole", cordM)];
  return {
    tube,
    pole,
    work_j: tube.energy_j - (setup.mass_kg * setup.speed_m_s ** 2) / 2,
    torque_n_m: pole.pull_n * setup.pole_m,
    end_s: endS(setup),
  };
}
