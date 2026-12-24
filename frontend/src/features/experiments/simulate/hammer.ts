/**
 * The hammer without a kick, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/dead_blow.py` — the blow of a head with loose shot in
 * stretches of sines and straight lines, the moment the shot lands, and the page's numbers beside a
 * solid head's — held to it by `simulate.test.ts`.
 *
 * Why here: every slider strikes anew at once, and the picture asks where the head is in every frame.
 * A change to the model is made in Python first.
 */

import { G } from "./constants";

export const HEAD_KG = 1.0;
export const SPEED = 5.0;
/** The faces, in the order the page offers them. */
export const FACE_KEYS = ["steel", "plastic", "rubber"] as const;
export type Face = (typeof FACE_KEYS)[number];
export const FACES: Record<Face, number> = { steel: 5.0e7, plastic: 2.0e6, rubber: 3.0e5 };
export const HALVINGS = 60;
export const MOST_STRETCHES = 12;

/** The engine's `Setup`: the shot's share of the head, its free way, m, the share of the speed given back, the face. */
export interface Setup {
  share: number;
  gap_m: number;
  restitution: number;
  face: Face;
}

/** The engine's `Stretch`: the shell between two events, `centre + a·cos + b·sin`, or in the air `a + b·t`. */
export interface Stretch {
  start: number;
  lasts: number;
  centre: number;
  a: number;
  b: number;
  omega: number;
  stiff: number;
  mass: number;
}

/** The engine's `Blow`. */
export interface Blow {
  stretches: readonly Stretch[];
  landed_s: number | null;
  pressed: boolean;
  shot_j: number;
  strikes: number;
}

/** The engine's `BlowFigures`. */
export interface BlowFigures {
  rebound: number;
  jump_m: number;
  peak_n: number;
  impulse_ns: number;
  push_s: number;
  landed_s: number | null;
  pressed: boolean;
  strikes: number;
  second_s: number | null;
  before_j: number;
  back_j: number;
  shot_j: number;
  struck_j: number;
  quiet_share: number;
  solid_rebound: number;
  solid_jump_m: number;
  solid_peak_n: number;
  solid_impulse_ns: number;
  solid_push_s: number;
  solid_struck_j: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ share, gap_m, restitution, face }: Setup): void {
  if (!(share >= 0 && share <= 0.8)) throw new RangeError("the shot is naught to 80 per cent of the head");
  if (!(gap_m >= 0.001 && gap_m <= 0.05)) throw new RangeError("the shot has 1 to 50 millimetres of free way");
  if (!(restitution >= 0.05 && restitution <= 1)) {
    throw new RangeError("a blow gives back 5 to 100 per cent of the speed");
  }
  if (!FACE_KEYS.includes(face)) throw new RangeError("the face is of steel, plastic or rubber");
}

/** The shell's way down so long after the stretch began, m. */
export function wayM(p: Stretch, since: number): number {
  if (p.omega === 0) return p.a + p.b * since;
  return p.centre + p.a * Math.cos(p.omega * since) + p.b * Math.sin(p.omega * since);
}

/** The shell's speed down, m/s. */
export function speedOf(p: Stretch, since: number): number {
  if (p.omega === 0) return p.b;
  return p.omega * (p.b * Math.cos(p.omega * since) - p.a * Math.sin(p.omega * since));
}

/** What the face presses with, N. */
export function forceN(p: Stretch, since: number): number {
  return p.stiff * (wayM(p, since) - p.centre);
}

function pressingFrom(start: number, way: number, speed: number, mass: number, stiff: number, centre: number): Stretch {
  const omega = Math.sqrt(stiff / mass);
  return { start, lasts: Infinity, centre, a: way - centre, b: speed / omega, omega, stiff, mass };
}

/** How long a pressing stretch lasts: until it turns (`reach` null) or lets go or is pressed to `reach` again. */
function until(p: Stretch, reach: number | null): number {
  const turn = Math.atan2(p.b, p.a) / p.omega;
  if (reach === null) return turn;
  const swing = Math.hypot(p.a, p.b);
  if (p.b > 0 && p.centre + swing > reach) return turn - Math.acos((reach - p.centre) / swing) / p.omega;
  return turn + Math.PI / (2 * p.omega);
}

/** When in this stretch the shot, still at full speed, has crossed its way. */
function landing(p: Stretch, gap: number): number | null {
  const ahead = (since: number) => SPEED * (p.start + since) - wayM(p, since) - gap;
  if (p.omega === 0) return -ahead(0) / (SPEED - p.b);
  if (ahead(p.lasts) < 0) return null;
  let [low, high] = [0, p.lasts];
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (ahead(middle) < 0) low = middle;
    else high = middle;
  }
  return high;
}

/** The blow from the first touch until the head flies off for good. */
export function strike(s: Setup): Blow {
  checkSetup(s);
  const stiff = FACES[s.face];
  const back = FACES[s.face] / s.restitution ** 2;
  const shot = s.share * HEAD_KG;
  let free = shot > 0;
  let mass = HEAD_KG - shot;
  let [t, way, speed] = [0, 0, SPEED];
  // Where the face was touched, and how deep it has been pressed from there.
  let [touch, deepest, fresh, pressing] = [0, 0, true, true];
  let landed: number | null = null;
  let [pressed, shotJ, strikes] = [false, 0, 1];
  const done: Stretch[] = [];
  for (let i = 0; i < MOST_STRETCHES; i++) {
    const dent = touch + deepest * (1 - s.restitution ** 2);
    let p: Stretch;
    if (!pressing) {
      const lasts = speed > 0 ? (touch - way) / speed : Infinity;
      p = { start: t, lasts, centre: 0, a: way, b: speed, omega: 0, stiff: 0, mass };
    } else if (fresh) {
      p = pressingFrom(t, way, speed, mass, stiff, touch);
      p = { ...p, lasts: until(p, null) };
    } else {
      p = pressingFrom(t, way, speed, mass, back, dent);
      p = { ...p, lasts: until(p, touch + deepest) };
    }
    const lands = free ? landing(p, s.gap_m) : null;
    if (lands !== null) p = { ...p, lasts: lands };
    done.push(p);
    if (p.lasts === Infinity) break;
    t += p.lasts;
    [way, speed] = [wayM(p, p.lasts), speedOf(p, p.lasts)];
    if (fresh && pressing) deepest = way - touch;
    if (lands !== null) {
      [landed, pressed, free] = [t, pressing, false];
      shotJ = (((mass * shot) / HEAD_KG) * (SPEED - speed) ** 2) / 2;
      speed = (mass * speed + shot * SPEED) / HEAD_KG;
      mass = HEAD_KG;
    } else if (!pressing) {
      [pressing, fresh, deepest] = [true, true, 0];
      strikes += 1;
    } else if (fresh) {
      [fresh, speed] = [false, 0];
    } else if (speed > 0) {
      fresh = true;
    } else {
      [pressing, touch] = [false, dent];
    }
  }
  return { stretches: done, landed_s: landed, pressed, shot_j: shotJ, strikes };
}

const pushes = (blow: Blow) => blow.stretches.filter((p) => p.omega > 0);
const total = (values: readonly number[]) => values.reduce((sum, v) => sum + v, 0);

/** The greatest force: at an end of a pressing stretch or where it turns. */
function peakN(blow: Blow): number {
  return pushes(blow).reduce((peak, p) => {
    const turn = Math.atan2(p.b, p.a) / p.omega;
    return Math.max(peak, forceN(p, Math.min(Math.max(turn, 0), p.lasts)));
  }, 0);
}

/** The force summed over the time, N·s: the sines' areas. */
function impulseNs(blow: Blow): number {
  return total(
    pushes(blow).map(
      (p) => (p.stiff / p.omega) * (p.a * Math.sin(p.omega * p.lasts) + p.b * (1 - Math.cos(p.omega * p.lasts))),
    ),
  );
}

/** When the head struck again: where the last flight that ends does so. */
function secondS(blow: Blow): number | null {
  if (blow.strikes === 1) return null;
  const flights = blow.stretches.filter((p) => p.omega === 0 && p.lasts < Infinity);
  const last = flights[flights.length - 1];
  return last.start + last.lasts;
}

/** The share of shot whose momentum just cancels the shell's bounce, if it lands late. */
const quietShare = (restitution: number) => restitution / (1 + restitution);

/** The same blow with a head that is solid through. */
export const solidOf = (s: Setup): Blow => strike({ ...s, share: 0 });

/** The page's numbers for the shot-filled head and, beside it, for a solid one, from their blows where
 *  the caller has them. */
export function figures(s: Setup, blow: Blow = strike(s), solid: Blow = solidOf(s)): BlowFigures {
  const rebound = -blow.stretches[blow.stretches.length - 1].b;
  const solidRebound = -solid.stretches[solid.stretches.length - 1].b;
  const before = (HEAD_KG * SPEED ** 2) / 2;
  const back = (HEAD_KG * rebound ** 2) / 2;
  return {
    rebound,
    jump_m: rebound ** 2 / (2 * G),
    peak_n: peakN(blow),
    impulse_ns: impulseNs(blow),
    push_s: total(pushes(blow).map((p) => p.lasts)),
    landed_s: blow.landed_s,
    pressed: blow.pressed,
    strikes: blow.strikes,
    second_s: secondS(blow),
    before_j: before,
    back_j: back,
    shot_j: blow.shot_j,
    struck_j: before - back - blow.shot_j,
    quiet_share: quietShare(s.restitution),
    solid_rebound: solidRebound,
    solid_jump_m: solidRebound ** 2 / (2 * G),
    solid_peak_n: peakN(solid),
    solid_impulse_ns: impulseNs(solid),
    solid_push_s: total(pushes(solid).map((p) => p.lasts)),
    solid_struck_j: before - (HEAD_KG * solidRebound ** 2) / 2,
  };
}
