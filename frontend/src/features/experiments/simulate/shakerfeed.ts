/**
 * Shaken uphill, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/vibratory_feeder.py` — the phases of the
 * shake that repeats itself, any moment of it, the part's speed and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and the bowl, the magnified track and the charts follow at once. No route and no time steps:
 * each phase is a closed form, its end is found by halving. Not ported: the page's first setting, which it takes from the defaults. A
 * change to the model is made in Python first.
 */

const G = 9.80665;
const THROW_MAX = Math.sqrt(1 + Math.PI ** 2);
/** The steepest slope the page sets, degrees. */
export const SLOPE_MAX = 8.0;
const HALVINGS = 60;
const SHAKES = 2000;
const SAME = 1e-13;
const TURN = 2 * Math.PI;

/** The engine's `Setup`: the slope and the shaking's direction, degrees, the swing, mm, the rate, Hz, and the friction coefficient. */
export interface Setup {
  slope_deg: number;
  shake_deg: number;
  swing_mm: number;
  rate_hz: number;
  friction: number;
}

export type Kind = "rest" | "forward" | "back" | "flight";

/** The engine's `Phase`. */
export interface Phase {
  kind: Kind;
  start: number;
  end: number;
  place: number;
  speed: number;
}

/** The engine's `Moment`. */
export interface Moment {
  along_mm: number;
  across_mm: number;
  way_mm: number;
  height_mm: number;
  track_mm_s: number;
  part_mm_s: number;
  press: number;
}

/** The engine's `Figures`. */
export interface Figures {
  throw: number;
  push_g: number;
  speed_mm_s: number;
  way_mm: number;
  efficiency: number;
  flight: number;
  forward: number;
  back: number;
  rest: number;
  hop_mm: number;
  least_mm: number;
  steepest_deg: number;
  most_mm: number;
}

/** An acceleration `a + b·sin`. */
type Rate = readonly [number, number];

interface Track {
  forward: Rate;
  back: Rate;
  flight: Rate;
  across: number;
  down: number;
  friction: number;
}

const radians = (deg: number) => (deg * Math.PI) / 180;

function within(name: string, v: number, lowest: number, highest: number): void {
  if (!(Number.isFinite(v) && v >= lowest && v <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
}

const omegaOf = (p: Setup) => TURN * p.rate_hz;
const gravityOf = (p: Setup) => (G * 1000) / (omegaOf(p) ** 2 * p.swing_mm);
const throwNumber = (p: Setup) => Math.sin(radians(p.shake_deg)) / (gravityOf(p) * Math.cos(radians(p.slope_deg)));

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(p: Setup): void {
  within("slope_deg", p.slope_deg, 0, SLOPE_MAX);
  within("shake_deg", p.shake_deg, 0, 60);
  within("swing_mm", p.swing_mm, 0.05, 0.5);
  within("rate_hz", p.rate_hz, 25, 100);
  within("friction", p.friction, 0.2, 0.8);
  if (throwNumber(p) > THROW_MAX) throw new Error("a flight must be over within one shake");
}

/** The widest swing the page sets at this slope, direction and rate, mm; whatever the swing in `p`. */
export function mostSwingMm(p: Setup): number {
  const across = omegaOf(p) ** 2 * Math.sin(radians(p.shake_deg));
  const longest = THROW_MAX * G * 1000 * Math.cos(radians(p.slope_deg));
  return across * 0.5 <= longest ? 0.5 : Math.floor((100 * longest) / across) / 100;
}

function trackOf(p: Setup, slopeDeg: number): Track {
  const slope = radians(slopeDeg);
  const shake = radians(p.shake_deg);
  const gravity = gravityOf(p);
  const mu = p.friction;
  const pull = gravity * Math.sin(slope);
  const down = gravity * Math.cos(slope);
  const along = Math.cos(shake);
  const across = Math.sin(shake);
  return {
    forward: [-pull - mu * down, along + mu * across],
    back: [-pull + mu * down, along - mu * across],
    flight: [-pull, along],
    across,
    down,
    friction: mu,
  };
}

const speedAt = (rate: Rate, speed: number, start: number, at: number) =>
  speed + rate[0] * (at - start) + rate[1] * (Math.cos(start) - Math.cos(at));

function wayAt(rate: Rate, speed: number, start: number, at: number): number {
  const gone = at - start;
  const wave = gone * Math.cos(start) - Math.sin(at) + Math.sin(start);
  return speed * gone + (rate[0] * gone * gone) / 2 + rate[1] * wave;
}

/** `phase` or as many whole shakes later as make it later than `at`. */
function nextAfter(phase: number, at: number): number {
  let later = phase;
  while (later <= at) later += TURN;
  return later;
}

/** From which phase to which the track pulls away under a resting part, so that it slides forwards (`sign` 1) or back (−1). */
function driveOf(track: Track, sign: 1 | -1): Rate | null {
  const [a, b] = sign > 0 ? track.forward : track.back;
  if (b <= 0 || Math.abs(a) >= b) return null;
  const edge = Math.asin(Math.abs(a) / b);
  return sign > 0 ? [edge, Math.PI - edge] : [Math.PI + edge, 2 * Math.PI - edge];
}

/** The place between `from` and `to` up to which `before` holds. */
function halve(from: number, to: number, before: (at: number) => boolean): number {
  let left = from;
  let right = to;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (left + right) / 2;
    if (before(middle)) left = middle;
    else right = middle;
  }
  return right;
}

/** When a slide begun at `start` with `speed` is over: the part and the track are equally fast; at the latest `end`. */
function slideEnd(track: Track, sign: 1 | -1, start: number, speed: number, end: number): number {
  const rate = sign > 0 ? track.forward : track.back;
  const slides = (at: number) => sign * speedAt(rate, speed, start, at) > 0;
  const drive = driveOf(track, sign);
  let left = start;
  while (left < end) {
    let right = end;
    if (drive !== null) {
      // While driven the slide only quickens; from there to the next drive it only slows.
      const closes = nextAfter(drive[1], left);
      const opens = closes - (drive[1] - drive[0]);
      if (left >= opens) {
        left = closes;
        continue;
      }
      right = Math.min(end, opens);
    }
    if (!slides(right)) return halve(left, right, slides);
    left = right;
  }
  return end;
}

/** When the track next pulls away under a part at rest since `at`, and which way; 0 if not before `end`. */
function nextSlide(track: Track, at: number, end: number): { begins: number; sign: 1 | -1 | 0 } {
  let begins = end;
  let sign: 1 | -1 | 0 = 0;
  for (const way of [1, -1] as const) {
    const drive = driveOf(track, way);
    if (drive === null) continue;
    const opens = Math.max(at, nextAfter(drive[1], at) - (drive[1] - drive[0]));
    if (opens < begins) {
      begins = opens;
      sign = way;
    }
  }
  return { begins, sign };
}

/** What a shake leaves: its phases, the way made and the speed against the track. */
interface Shaken {
  phases: Phase[];
  place: number;
  speed: number;
}

/** The phases on the track from `start` to `end`, and the place and the speed there. */
function onTheTrack(track: Track, start: number, first: number, from: number, end: number): Shaken {
  const phases: Phase[] = [];
  let at = start;
  let speed = first;
  let place = from;
  while (at < end) {
    let sign: 1 | -1 = speed > 0 ? 1 : -1;
    if (speed === 0) {
      const next = nextSlide(track, at, end);
      if (next.begins > at) phases.push({ kind: "rest", start: at, end: next.begins, place, speed: 0 });
      at = next.begins;
      if (next.sign === 0) break;
      sign = next.sign;
    }
    const rate = sign > 0 ? track.forward : track.back;
    const stop = slideEnd(track, sign, at, speed, end);
    phases.push({ kind: sign > 0 ? "forward" : "back", start: at, end: stop, place, speed });
    place += wayAt(rate, speed, at, stop);
    speed = stop >= end ? speedAt(rate, speed, at, stop) : 0;
    at = stop;
  }
  return { phases, place, speed };
}

/** One shake begun with `first` against the track. */
function shake(track: Track, first: number): Shaken {
  if (track.across <= track.down) return onTheTrack(track, 0, first, 0, TURN);
  const start = Math.asin(track.down / track.across);
  const fall: Rate = [-track.down, track.across];
  // Until then the track falls away faster than the part does.
  const lands = halve(Math.PI - start, start + TURN, (at) => wayAt(fall, 0, start, at) > 0);
  const place = wayAt(track.flight, first, start, lands);
  const arrives = speedAt(track.flight, first, start, lands);
  const brake = track.friction * Math.abs(speedAt(fall, 0, start, lands));
  const speed = Math.abs(arrives) <= brake ? 0 : arrives - Math.sign(arrives) * brake;
  const rest = onTheTrack(track, lands, speed, place, start + TURN);
  return { ...rest, phases: [{ kind: "flight", start, end: lands, place: 0, speed: first }, ...rest.phases] };
}

function steadyOf(track: Track): Phase[] {
  let speed = 0;
  let phases: Phase[] = [];
  for (let i = 0; i < SHAKES; i++) {
    const shaken = shake(track, speed);
    phases = shaken.phases;
    if (Math.abs(shaken.speed - speed) <= SAME) break;
    speed = shaken.speed;
  }
  return phases;
}

const rateOf = (track: Track, kind: Kind): Rate => (kind === "rest" ? [0, 0] : track[kind]);

/** The way up the track in one steady shake, in swings. */
function madeOn(track: Track): number {
  const phases = steadyOf(track);
  const last = phases[phases.length - 1];
  return last.place + wayAt(rateOf(track, last.kind), last.speed, last.start, last.end);
}

/** The phases of the shake that repeats itself. */
export function steady(p: Setup): Phase[] {
  checkSetup(p);
  return steadyOf(trackOf(p, p.slope_deg));
}

/** The part's mean speed up the track, mm/s; below naught it slides down. */
export function speedMmS(p: Setup): number {
  checkSetup(p);
  return madeOn(trackOf(p, p.slope_deg)) * p.swing_mm * p.rate_hz;
}

/** The phase in which the steady shake is when `share` of it is over. */
export function phaseAt(phases: readonly Phase[], share: number): Phase {
  const at = phases[0].start + TURN * share;
  return phases.find((phase) => at < phase.end) ?? phases[phases.length - 1];
}

/** The steady shake `phases` of `p` when `share` of it is over, 0 to 1. */
export function moment(p: Setup, phases: readonly Phase[], share: number): Moment {
  within("share", share, 0, 1);
  const track = trackOf(p, p.slope_deg);
  const omega = omegaOf(p);
  const at = phases[0].start + TURN * share;
  const now = phaseAt(phases, share);
  const rate = rateOf(track, now.kind);
  const aloft = now.kind === "flight";
  const along = Math.cos(radians(p.shake_deg));
  const speed = speedAt(rate, now.speed, now.start, at);
  return {
    along_mm: p.swing_mm * along * Math.sin(at),
    across_mm: p.swing_mm * track.across * Math.sin(at),
    way_mm: p.swing_mm * (now.place + wayAt(rate, now.speed, now.start, at)),
    height_mm: aloft ? p.swing_mm * Math.max(0, wayAt([-track.down, track.across], 0, now.start, at)) : 0,
    track_mm_s: omega * p.swing_mm * along * Math.cos(at),
    part_mm_s: omega * p.swing_mm * (along * Math.cos(at) + speed),
    press: aloft ? 0 : Math.max(0, track.down - track.across * Math.sin(at)) / gravityOf(p),
  };
}

/** The slope at which the part, shaken so, no longer climbs, degrees; the page's steepest if it climbs there too. */
function steepestDeg(p: Setup): number {
  const climbs = (slope: number) => madeOn(trackOf(p, slope)) > 1e-9;
  if (!climbs(0)) return 0;
  return climbs(SLOPE_MAX) ? SLOPE_MAX : halve(0, SLOPE_MAX, climbs);
}

/** The page's numbers for `p`. */
export function figures(p: Setup): Figures {
  const phases = steady(p);
  const share = { flight: 0, forward: 0, back: 0, rest: 0 };
  for (const phase of phases) share[phase.kind] += (phase.end - phase.start) / TURN;
  const track = trackOf(p, p.slope_deg);
  const way = madeOn(track) * p.swing_mm;
  const heights = Array.from({ length: 201 }, (_, i) => moment(p, phases, i / 200).height_mm);
  const [a, b] = track.forward;
  return {
    throw: throwNumber(p),
    push_g: 1 / gravityOf(p),
    speed_mm_s: way * p.rate_hz,
    way_mm: way,
    efficiency: way / (TURN * p.swing_mm * Math.cos(radians(p.shake_deg))),
    ...share,
    hop_mm: Math.max(...heights),
    least_mm: (p.swing_mm * -a) / b,
    steepest_deg: steepestDeg(p),
    most_mm: mostSwingMm(p),
  };
}
