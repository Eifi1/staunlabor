/**
 * The Moon's one face, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/tidal_locking.py` — a moon's
 * spin braked evenly by its planet until one turn takes as long as one round, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and lets the time run, and the drawing follows at once. Closed forms, no time loop. A change
 * to the model is made in Python first.
 */

const G = 6.6743e-11;
const YEAR_S = 365.25 * 86400;
const INERTIA = 0.4;
const MOON_GIVE = 0.0011;
const QUALITY = 100;
const ROCK = 3e10;
const ICE = 4e9;
export const AGE_A = 4.5e9;
export const DISTANCE = [0.1, 3] as const;
export const TURN_H = [4, 48] as const;

/** The engine's `BODIES`, the page's moons in the order it offers them. */
export const MOONS = ["moon", "titan", "iapetus", "himalia"] as const;
export type Moon = (typeof MOONS)[number];

interface Body {
  mass_kg: number;
  radius_m: number;
  distance_m: number;
  planet_kg: number;
  rigidity: number;
}

const BODIES: Readonly<Record<Moon, Body>> = {
  moon: { mass_kg: 7.346e22, radius_m: 1.7371513e6, distance_m: 3.84399e8, planet_kg: 5.97217e24, rigidity: ROCK },
  titan: { mass_kg: 1.345180354e23, radius_m: 2.574765e6, distance_m: 1.22187e9, planet_kg: 5.68317e26, rigidity: ICE },
  iapetus: { mass_kg: 1.8056591e21, radius_m: 7.343e5, distance_m: 3.5617e9, planet_kg: 5.68317e26, rigidity: ICE },
  himalia: { mass_kg: 4.2e18, radius_m: 7.0e4, distance_m: 1.138869e10, planet_kg: 1.898125e27, rigidity: ROCK },
};

/** The engine's `Setup`: the moon, its distance as a share of the real one, its first turn, h, and how much of the time shown has gone. */
export interface Setup {
  moon: Moon;
  distance: number;
  turn_h: number;
  gone: number;
}

/** The engine's `Figures`. */
export interface MoonfaceFigures {
  state: "fast" | "slow" | "locked" | "unlocked";
  time_a: number;
  lock_a: number;
  turn_h: number;
  round_d: number;
  ratio: number;
  first_ratio: number;
  again_h: number | null;
  distance_km: number;
  lift_km: number;
  give: number;
}

const within = (v: number, [low, high]: readonly [number, number]) => Number.isFinite(v) && v >= low && v <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!MOONS.includes(s.moon)) throw new Error(`no such moon: ${s.moon}`);
  if (!within(s.distance, DISTANCE)) throw new Error("the distance is 0.1 to 3 times the real one");
  if (!within(s.turn_h, TURN_H)) throw new Error("the first turn takes 4 to 48 hours");
  if (!within(s.gone, [0, 1])) throw new Error("the time gone is 0 to 1");
}

/** `k₂/Q`: the Moon's as measured, any other's by the rule for a ball of rock or ice. */
function giveOf(moon: Moon): number {
  if (moon === "moon") return MOON_GIVE;
  const b = BODIES[moon];
  const weight = (3 * G * b.mass_kg ** 2) / (4 * Math.PI * b.radius_m ** 4);
  return 1.5 / (1 + (19 * b.rigidity) / (2 * weight)) / QUALITY;
}

/** `(3/2)·(k₂/Q)·(1/C)·(M/m)·(R/a)³·GM/a³`, rad/s²: how fast the turning changes. */
function brake(b: Body, a: number, give: number): number {
  const pull = (G * b.planet_kg) / a ** 3;
  return ((1.5 * give) / INERTIA) * (b.planet_kg / b.mass_kg) * (b.radius_m / a) ** 3 * pull;
}

function stateOf(s: Setup, done: number, first: number, n: number): MoonfaceFigures["state"] {
  if (done >= 1) return "locked";
  if (s.gone >= 1) return "unlocked";
  return first > n ? "fast" : "slow";
}

/** The page's numbers at `s`. */
export function figures(s: Setup): MoonfaceFigures {
  checkSetup(s);
  const b = BODIES[s.moon];
  const a = s.distance * b.distance_m;
  const give = giveOf(s.moon);
  const both = b.planet_kg + b.mass_kg;
  const n = Math.sqrt((G * both) / a ** 3);
  const first = (2 * Math.PI) / (s.turn_h * 3600);
  const lock = Math.abs(first - n) / brake(b, a, give) / YEAR_S;
  const done = lock > 0 ? s.gone * Math.min(1, AGE_A / lock) : 1;
  const spin = done >= 1 ? n : first + (n - first) * done;
  const state = stateOf(s, done, first, n);
  const path = ((b.planet_kg * b.mass_kg) / both) * Math.sqrt(G * both * a);
  const lost = INERTIA * b.mass_kg * b.radius_m ** 2 * (first - n) * done;
  return {
    state,
    time_a: lock * done,
    lock_a: lock,
    turn_h: (2 * Math.PI) / spin / 3600,
    round_d: (2 * Math.PI) / n / 86400,
    ratio: spin / n,
    first_ratio: first / n,
    again_h: state === "locked" ? null : (2 * Math.PI) / Math.abs(spin - n) / 3600,
    distance_km: a / 1000,
    lift_km: (((2 * lost) / path) * a) / 1000 + 0,
    give,
  };
}
