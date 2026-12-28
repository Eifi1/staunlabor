/**
 * The crack before the shot, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/bullet_crack.py`: when a
 * bullet's own crack and the gun's bang arrive at a microphone, where the crack was sent from, and the distance worked out from the time
 * between; held to it by `simulate.test.ts`.
 *
 * Why here: the page draws the shot frame by frame. Closed forms but for one place found by halving, no time loop. A change to the model is
 * made in Python first.
 */

const SOUND_0 = 331.3;
const ZERO_K = 273.15;
const FITTED_M_S = [841, 749.5] as const;
const FITTED_M = 135;
const BRAKE = (Math.sqrt(FITTED_M_S[0]) - Math.sqrt(FITTED_M_S[1])) / FITTED_M;
export const ASSUMED_M_S = 800;

export const ALONG_M: readonly [number, number] = [5, 1000];
export const BESIDE_M: readonly [number, number] = [0, 200];
export const MUZZLE_M_S: readonly [number, number] = [300, 1000];
export const TEMPERATURE_C: readonly [number, number] = [-20, 40];

const HALVINGS = 60;
const PIECES = 32;

/** The engine's `Air`. */
export type Air = "brakes" | "even";

/** The engine's `Setup`. */
export interface Setup {
  along_m: number;
  beside_m: number;
  muzzle_m_s: number;
  temperature_c: number;
  air: Air;
}

/** The engine's `ShotFigures`. */
export interface ShotFigures {
  sound_m_s: number;
  gun_m: number;
  blast_s: number;
  crack_s: number | null;
  gap_s: number | null;
  sent_m: number | null;
  apart_deg: number | null;
  estimate_m: number | null;
  shortcut_m: number | null;
  cone_deg: number | null;
  passing_m_s: number | null;
  reach_m: number | null;
}

/** The engine's `Moment`. */
export interface Moment {
  bullet_m: number;
  blast_m: number;
  front: [number, number][];
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the way, m,", s.along_m, ALONG_M],
    ["the distance beside it, m,", s.beside_m, BESIDE_M],
    ["the bullet's speed, m/s,", s.muzzle_m_s, MUZZLE_M_S],
    ["the temperature, °C,", s.temperature_c, TEMPERATURE_C],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
  if (s.air !== "brakes" && s.air !== "even") throw new Error("the air brakes the bullet or leaves it even");
}

const degrees = (radians: number) => (180 / Math.PI) * radians;

function soundMS(celsius: number): number {
  return SOUND_0 * Math.sqrt(1 + celsius / ZERO_K);
}

const brakeOf = (s: Setup) => (s.air === "brakes" ? BRAKE : 0);

function speedMS(s: Setup, x: number): number {
  return (Math.sqrt(s.muzzle_m_s) - brakeOf(s) * x) ** 2;
}

function flightS(s: Setup, x: number): number {
  return x / Math.sqrt(s.muzzle_m_s * speedMS(s, x));
}

function reachM(s: Setup): number {
  const sound = soundMS(s.temperature_c);
  if (s.muzzle_m_s <= sound) return 0;
  const brake = brakeOf(s);
  return brake ? (Math.sqrt(s.muzzle_m_s) - Math.sqrt(sound)) / brake : Infinity;
}

function sentM(s: Setup): number | null {
  const sound = soundMS(s.temperature_c);
  const laterIsSooner = (x: number) => {
    const ahead = s.along_m - x;
    return sound * Math.hypot(ahead, s.beside_m) < speedMS(s, x) * ahead;
  };
  if (!laterIsSooner(0)) return null;
  let low = 0;
  let high = Math.min(s.along_m, reachM(s));
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    if (laterIsSooner(middle)) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** When the crack arrives and how far apart crack and gun are heard; nothing where there is no crack. */
function crackOf(s: Setup, sent: number | null, sound: number): { crack: number | null; apart: number | null } {
  if (sent === null) return { crack: null, apart: null };
  const ahead = s.along_m - sent;
  const aside = Math.atan2(s.beside_m, ahead) - Math.atan2(s.beside_m, s.along_m);
  return { crack: flightS(s, sent) + Math.hypot(ahead, s.beside_m) / sound, apart: degrees(aside) };
}

export function figures(setup: Setup): ShotFigures {
  checkSetup(setup);
  const sound = soundMS(setup.temperature_c);
  const gun = Math.hypot(setup.along_m, setup.beside_m);
  const reach = reachM(setup);
  const sent = sentM(setup);
  const { crack, apart } = crackOf(setup, sent, sound);
  const gap = crack === null ? null : gun / sound - crack;
  return {
    sound_m_s: sound,
    gun_m: gun,
    blast_s: gun / sound,
    crack_s: crack,
    gap_s: gap,
    sent_m: sent,
    apart_deg: apart,
    estimate_m: gap === null ? null : gap / (1 / sound - 1 / ASSUMED_M_S),
    shortcut_m: gap === null ? null : gap * sound,
    cone_deg: reach > 0 ? degrees(Math.asin(sound / setup.muzzle_m_s)) : null,
    passing_m_s: setup.along_m < reach ? speedMS(setup, setup.along_m) : null,
    reach_m: Number.isFinite(reach) ? reach : null,
  };
}

export function moment(setup: Setup, t: number): Moment {
  checkSetup(setup);
  if (!(t >= 0)) throw new Error("the time must be naught or more");
  const sound = soundMS(setup.temperature_c);
  const reach = reachM(setup);
  if (reach === 0) return { bullet_m: setup.muzzle_m_s * t, blast_m: sound * t, front: [] };
  const flown = (setup.muzzle_m_s * t) / (1 + brakeOf(setup) * Math.sqrt(setup.muzzle_m_s) * t);
  const last = Math.min(flown, reach);
  const bullet = flown > reach ? reach + sound * (t - flightS(setup, reach)) : flown;
  const front = Array.from({ length: PIECES + 1 }, (_, i): [number, number] => {
    const x = (last * i) / PIECES;
    const gone = sound * Math.max(0, t - flightS(setup, x));
    const cosine = Math.min(1, sound / speedMS(setup, x));
    return [x + gone * cosine, gone * Math.sqrt(1 - cosine ** 2)];
  });
  return { bullet_m: bullet, blast_m: sound * t, front };
}
