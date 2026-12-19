/**
 * The ballistic pendulum, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ballistic.py` — the pendulum's mass at
 * the point struck, the hit by Newton's law of restitution, the swing after it
 * exactly by Jacobi's functions (below and over the top), the speed read back
 * from the ribbon's chord and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader throws and moves the sliders, and the swing is drawn at
 * 60 frames a second, an angle a frame. Closed forms, no time loop; Jacobi's
 * functions and `K` are the shared pendulum's port (`pendulum.ts`). Not ported:
 * the exhibit's box, ball and hard face (`START_*`, `HARD_RESTITUTION`), which
 * the page takes from the defaults. A change to the model is made in Python
 * first.
 */

import { G } from "./constants";
import { ellipk, jacobi } from "./pendulum";
import { degrees, fmod } from "./python";

export const INCH_M = 0.0254;
export const POUND_KG = 0.45359237;
export const LEAST_PENDULUM_KG = 0.05;
export const MOST_PENDULUM_KG = 200.0;
export const LEAST_LENGTH_M = 0.05;
export const MOST_LENGTH_M = 5.0;
export const LEAST_BALL_KG = 1e-4;
export const MOST_BALL_KG = 10.0;
export const MOST_SPEED_M_S = 2000.0;

/** The engine's `Pendulum`: its mass, and from the axis the point struck, the centre of gravity, the
 *  centre of oscillation (I = M·a·o) and the ribbon, m. */
export interface Pendulum {
  mass_kg: number;
  impact_m: number;
  gravity_m: number;
  oscillation_m: number;
  ribbon_m: number;
}

/** The engine's `Shot`: the ball's mass and speed, and the restitution (naught: it stays). */
export interface Shot {
  ball_kg: number;
  speed_m_s: number;
  restitution: number;
}

/** The engine's `Hit`. */
export interface Hit {
  point_m_s: number;
  ball_m_s: number;
  rate_rad_s: number;
}

/** The engine's `BallisticFigures`. */
export interface BallisticFigures {
  struck_kg: number;
  point_m_s: number;
  ball_m_s: number;
  rate_rad_s: number;
  modulus: number;
  over: boolean;
  top_deg: number | null;
  chord_m: number | null;
  rise_m: number | null;
  period_s: number | null;
  small_period_s: number;
  ball_j: number;
  kept: number;
  flown: number;
  lost: number;
  read_m_s: number | null;
  higher: number;
}

const finite = (x: number) => Number.isFinite(x);

/** The engine's `Pendulum.__post_init__`: the same bounds, the same refusals. */
export function checkPendulum(p: Pendulum): void {
  if (!(finite(p.mass_kg) && p.mass_kg >= LEAST_PENDULUM_KG && p.mass_kg <= MOST_PENDULUM_KG)) {
    throw new Error(`a pendulum weighs ${LEAST_PENDULUM_KG} to ${MOST_PENDULUM_KG} kg`);
  }
  for (const length of [p.impact_m, p.gravity_m, p.oscillation_m, p.ribbon_m]) {
    if (!(finite(length) && length >= LEAST_LENGTH_M && length <= MOST_LENGTH_M)) {
      throw new Error(`a pendulum's lengths are ${LEAST_LENGTH_M} to ${MOST_LENGTH_M} m`);
    }
  }
  if (p.oscillation_m < p.gravity_m) {
    throw new Error("the centre of oscillation is no nearer the axis than the centre of gravity");
  }
}

/** The engine's `Shot.__post_init__`. */
export function checkShot(s: Shot): void {
  if (!(finite(s.ball_kg) && s.ball_kg >= LEAST_BALL_KG && s.ball_kg <= MOST_BALL_KG)) {
    throw new Error(`a ball weighs ${LEAST_BALL_KG * 1000} g to ${MOST_BALL_KG} kg`);
  }
  if (!(finite(s.speed_m_s) && s.speed_m_s >= 0 && s.speed_m_s <= MOST_SPEED_M_S)) {
    throw new Error(`a ball strikes at naught to ${MOST_SPEED_M_S} m/s`);
  }
  if (!(finite(s.restitution) && s.restitution >= 0 && s.restitution <= 1)) {
    throw new Error("a restitution is naught to one");
  }
}

/** The engine's `Shot.stays`: a restitution of naught. */
const stays = (s: Shot) => s.restitution === 0;

/** The engine's `box`: the box of sand on four rods, one point at the rods' length. */
export function box(massKg = 1.0, lengthM = 1.0): Pendulum {
  const p = { mass_kg: massKg, impact_m: lengthM, gravity_m: lengthM, oscillation_m: lengthM, ribbon_m: lengthM };
  checkPendulum(p);
  return p;
}

export const ROBINS: Pendulum = {
  mass_kg: (56 + 3 / 16) * POUND_KG,
  impact_m: 66 * INCH_M,
  gravity_m: 52 * INCH_M,
  oscillation_m: (62 + 2 / 3) * INCH_M,
  ribbon_m: (71 + 1 / 8) * INCH_M,
};
export const ROBINS_BALL_KG = POUND_KG / 12;
export const ROBINS_CHORD_M = 17.25 * INCH_M;

/** `M_s = M·a·o/i²`: the pendulum's mass as it resists a blow at the point struck. */
export function struckKg(p: Pendulum): number {
  return (p.mass_kg * p.gravity_m * p.oscillation_m) / p.impact_m ** 2;
}

/** `V = (1 + e)·m·v/(m + M_s)`, `v' = (m − e·M_s)·v/(m + M_s)`. */
export function hit(p: Pendulum, s: Shot): Hit {
  const m = s.ball_kg;
  const ms = struckKg(p);
  const v = s.speed_m_s;
  const e = s.restitution;
  const point = ((1 + e) * m * v) / (m + ms);
  return { point_m_s: point, ball_m_s: ((m - e * ms) * v) / (m + ms), rate_rad_s: point / p.impact_m };
}

/** `μ = M·a (+ m·i)`. */
export function momentKgM(p: Pendulum, s: Shot): number {
  return p.mass_kg * p.gravity_m + (stays(s) ? s.ball_kg * p.impact_m : 0.0);
}

/** `J = M·a·o (+ m·i²)`. */
export function inertiaKgM2(p: Pendulum, s: Shot): number {
  return p.mass_kg * p.gravity_m * p.oscillation_m + (stays(s) ? s.ball_kg * p.impact_m ** 2 : 0.0);
}

/** `ω₀ = √(g·μ/J)`. */
function smallRate(p: Pendulum, s: Shot): number {
  return Math.sqrt((G * momentKgM(p, s)) / inertiaKgM2(p, s));
}

/** `κ = ω/(2ω₀) = sin(θ_max/2)`. */
export function modulus(p: Pendulum, s: Shot): number {
  return hit(p, s).rate_rad_s / (2 * smallRate(p, s));
}

/** `θ(t) = 2·am(ωt/2, 2ω₀/ω)` (DLMF 22.19.3), degrees, counted on through every turn. */
export function angleDeg(p: Pendulum, s: Shot, t: number): number {
  if (!(finite(t) && t >= 0)) throw new Error("a time after the hit is naught or more");
  const k = modulus(p, s);
  const w0 = smallRate(p, s);
  if (k === 0) return 0.0;
  if (k <= 1) {
    const u = k === 1 ? w0 * t : fmod(w0 * t, 4 * ellipk(k * k));
    const [sn] = jacobi(u, k * k);
    return degrees(2 * Math.asin(Math.max(-1.0, Math.min(1.0, k * sn))));
  }
  const half = 2 * ellipk(1 / (k * k));
  const u = k * w0 * t;
  const turns = Math.floor(u / half);
  const [sn, cn] = jacobi(u - turns * half, 1 / (k * k));
  return degrees(2 * (Math.atan2(sn, cn) + turns * Math.PI));
}

/** A whole swing, `4K(κ²)/ω₀`; over the top a turn, `2K(1/κ²)/(κω₀)`; null at κ = 1. */
function periodS(p: Pendulum, s: Shot): number | null {
  const k = modulus(p, s);
  const w0 = smallRate(p, s);
  if (k < 1) return (4 * ellipk(k * k)) / w0;
  if (k === 1) return null;
  return (2 * ellipk(1 / (k * k))) / (k * w0);
}

/** `v = (c/r)·√(g·μ·J)/(m·i)`: the speed read from the ribbon, as if the ball stayed in. */
export function speedFromChord(p: Pendulum, ballKg: number, chordM: number): number {
  if (!(finite(chordM) && chordM >= 0 && chordM <= 2 * p.ribbon_m)) {
    throw new Error("a ribbon is drawn out naught to twice its distance from the axis");
  }
  const s: Shot = { ball_kg: ballKg, speed_m_s: 0.0, restitution: 0.0 };
  checkShot(s);
  const root = Math.sqrt(G * momentKgM(p, s) * inertiaKgM2(p, s));
  return ((chordM / p.ribbon_m) * root) / (ballKg * p.impact_m);
}

export const ROBINS_SPEED_M_S = speedFromChord(ROBINS, ROBINS_BALL_KG, ROBINS_CHORD_M);

/** The page's numbers for `s` striking `p`. */
export function figures(p: Pendulum, s: Shot): BallisticFigures {
  checkPendulum(p);
  checkShot(s);
  const h = hit(p, s);
  const k = modulus(p, s);
  const swinging = 0.5 * inertiaKgM2(p, s) * h.rate_rad_s ** 2;
  const flying = stays(s) ? 0.0 : 0.5 * s.ball_kg * h.ball_m_s ** 2;
  const ball = 0.5 * s.ball_kg * s.speed_m_s ** 2;
  const swings = k <= 1;
  const chord = swings ? 2 * p.ribbon_m * k : null;
  const stuck = modulus(p, { ball_kg: s.ball_kg, speed_m_s: s.speed_m_s, restitution: 0.0 });
  return {
    struck_kg: struckKg(p),
    point_m_s: h.point_m_s,
    ball_m_s: h.ball_m_s,
    rate_rad_s: h.rate_rad_s,
    modulus: k,
    over: !swings,
    top_deg: swings ? degrees(2 * Math.asin(k)) : null,
    chord_m: chord,
    rise_m: swings ? 2 * p.impact_m * k * k : null,
    period_s: periodS(p, s),
    small_period_s: (2 * Math.PI) / smallRate(p, s),
    ball_j: ball,
    kept: ball > 0 ? swinging / ball : 0.0,
    flown: ball > 0 ? flying / ball : 0.0,
    lost: ball > 0 ? Math.max(0.0, (ball - swinging - flying) / ball) : 0.0,
    read_m_s: chord !== null ? speedFromChord(p, s.ball_kg, chord) : null,
    higher: stuck > 0 ? (k / stuck) ** 2 : 1.0,
  };
}
