/**
 * A jump on a scale, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/jump_force.py` (the
 * curve of the readings in six parts, what its integrals say of speed and height, the landing and the page's figures),
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the drawing plays the jump at 60 frames a second. Closed forms, no time
 * loop. A change to the model is made in Python first.
 */

const G = 9.80665;
/** How far the centre of mass is above standing as the feet leave the ground, m. */
export const TIPTOE_M = 0.09;
const END_POWER = 5;
const RISE_S = 1.0;

type Range = readonly [number, number];
export const MASS_KG: Range = [30.0, 120.0];
export const LEAST: Range = [0.1, 0.9];
export const MOST: Range = [2.2, 3.2];
export const DEPTH_CM: Range = [10.0, 45.0];
export const LOWER_CM: Range = [0.0, 4.0];
export const GIVE_CM: Range = [15.0, 45.0];

/** The engine's `Setup`. */
export interface Setup {
  mass_kg: number;
  least: number;
  most: number;
  depth_cm: number;
  lower_cm: number;
  give_cm: number;
}

/** The engine's `Times`: how long each part lasts, s. */
interface Times {
  dip_s: number;
  brake_s: number;
  push_s: number;
  flight_s: number;
  landing_s: number;
  rise_s: number;
}

/** The engine's `Moment`: the part, the reading as a share of the weight, speed, height and the feet's height. */
export interface Moment {
  part: "dip" | "brake" | "push" | "flight" | "landing" | "rise" | "stand";
  share: number;
  speed_m_s: number;
  height_m: number;
  feet_m: number;
}

/** The engine's `Figures`. */
export interface ForceplateFigures {
  least_kg: number;
  most_kg: number;
  landing_kg: number;
  takeoff_m_s: number;
  height_m: number;
  clock_m: number;
  contact_s: number;
  last_s: number;
  flight_s: number;
  total_s: number;
  push_ns: number;
  flight_ns: number;
  landing_ns: number;
  mean_kg: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(s: Setup): void {
  const bounds: [number, Range, string][] = [
    [s.mass_kg, MASS_KG, "the jumper has 30 to 120 kg"],
    [s.least, LEAST, "the least reading is 0.1 to 0.9 of the weight"],
    [s.most, MOST, "the greatest reading is 2.2 to 3.2 times the weight"],
    [s.depth_cm, DEPTH_CM, "the body dips by 10 to 45 cm"],
    [s.lower_cm, LOWER_CM, "the body lands 0 to 4 cm lower than it left"],
    [s.give_cm, GIVE_CM, "the landing gives 15 to 45 cm"],
  ];
  for (const [value, [low, high], what] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(what);
  }
}

/** `(1 − cos πs)/2` with its first and second integral. */
function halfWave(s: number): [number, number, number] {
  const turn = 1 - Math.cos(Math.PI * s);
  return [turn / 2, s / 2 - Math.sin(Math.PI * s) / (2 * Math.PI), (s * s) / 4 - turn / (2 * Math.PI ** 2)];
}

const ratio = (s: Setup) => (1 - s.least) / (s.least + s.most - 2);

function dip(s: Setup): number {
  const r = ratio(s);
  const [, once, twice] = halfWave(1);
  const letGo = 1 - s.least;
  const fallen = letGo * twice + letGo * once * r - r * r * ((s.most - s.least) * twice - letGo / 2);
  return Math.sqrt(s.depth_cm / 100 / (G * fallen));
}

function push(s: Setup): [number, number] {
  const n = END_POWER;
  const twice = s.most * (0.5 - 1 / ((n + 1) * (n + 2))) - 0.5;
  const time = Math.sqrt((s.depth_cm / 100 + TIPTOE_M) / (G * twice));
  return [time, G * time * ((s.most * n) / (n + 1) - 1)];
}

function touchdown(s: Setup): number {
  const [, up] = push(s);
  return Math.sqrt(up * up + (2 * G * s.lower_cm) / 100);
}

function landing(s: Setup): [number, number] {
  const down = touchdown(s);
  const way = TIPTOE_M - s.lower_cm / 100 + s.give_cm / 100;
  const time = (6 / G) * (Math.sqrt((down * down) / 4 + (G * way) / 3) - down / 2);
  return [time, Math.PI * (down / (2 * G * time) + 0.25)];
}

export function times(s: Setup): Times {
  check(s);
  const first = dip(s);
  const [pushed, up] = push(s);
  return {
    dip_s: first,
    brake_s: first * ratio(s),
    push_s: pushed,
    flight_s: (up + touchdown(s)) / G,
    landing_s: landing(s)[0],
    rise_s: RISE_S,
  };
}

function onTheWayDown(s: Setup, t: Times, at: number): Moment {
  const letGo = 1 - s.least;
  if (at < t.dip_s) {
    const [now, once, twice] = halfWave(at / t.dip_s);
    return {
      part: "dip",
      share: 1 - letGo * now,
      speed_m_s: -G * t.dip_s * letGo * once,
      height_m: -G * t.dip_s ** 2 * letGo * twice,
      feet_m: 0,
    };
  }
  const [, whole, sunk] = halfWave(1);
  const speed = -G * t.dip_s * letGo * whole;
  const u = (at - t.dip_s) / t.brake_s;
  const [now, once, twice] = halfWave(u);
  const rise = s.most - s.least;
  return {
    part: "brake",
    share: s.least + rise * now,
    speed_m_s: speed + G * t.brake_s * (rise * once - letGo * u),
    height_m:
      -G * t.dip_s ** 2 * letGo * sunk +
      speed * t.brake_s * u +
      G * t.brake_s ** 2 * (rise * twice - (letGo * u * u) / 2),
    feet_m: 0,
  };
}

function pushing(s: Setup, t: Times, at: number): Moment {
  const n = END_POWER;
  const u = at / t.push_s;
  const climbed = G * t.push_s ** 2 * (s.most * ((u * u) / 2 - u ** (n + 2) / ((n + 1) * (n + 2))) - (u * u) / 2);
  return {
    part: "push",
    share: s.most * (1 - u ** n),
    speed_m_s: G * t.push_s * (s.most * (u - u ** (n + 1) / (n + 1)) - u),
    height_m: climbed - s.depth_cm / 100,
    feet_m: 0,
  };
}

function flying(s: Setup, t: Times, at: number): Moment {
  const [, up] = push(s);
  const risen = up * at - (G * at * at) / 2;
  const feet = risen + ((s.lower_cm / 100) * at) / t.flight_s;
  return {
    part: "flight",
    share: 0,
    speed_m_s: up - G * at,
    height_m: TIPTOE_M + risen,
    feet_m: Math.max(0, feet),
  };
}

function landingMoment(s: Setup, t: Times, at: number): Moment {
  const time = t.landing_s;
  const q = landing(s)[1];
  const u = at / time;
  const turn = Math.PI * u;
  const gained = (u * u) / 2 - u + (q * (1 - Math.cos(turn))) / Math.PI;
  const fallen = u ** 3 / 6 - (u * u) / 2 + (q * (u - Math.sin(turn) / Math.PI)) / Math.PI;
  const down = touchdown(s);
  return {
    part: "landing",
    share: u + q * Math.sin(turn),
    speed_m_s: G * time * gained - down,
    height_m: TIPTOE_M - s.lower_cm / 100 - down * at + G * time * time * fallen,
    feet_m: 0,
  };
}

function standingUp(s: Setup, t: Times, at: number): Moment {
  const whole = 2 * Math.PI;
  const turn = (whole * at) / t.rise_s;
  const give = s.give_cm / 100;
  const swing = (whole * give) / (G * t.rise_s ** 2);
  return {
    part: "rise",
    share: 1 + swing * Math.sin(turn),
    speed_m_s: (give / t.rise_s) * (1 - Math.cos(turn)),
    height_m: (give * (turn - Math.sin(turn))) / whole - give,
    feet_m: 0,
  };
}

/** The jump `atS` seconds after the body begins to let go; standing still after its end. */
export function moment(s: Setup, atS: number): Moment {
  if (!(Number.isFinite(atS) && atS >= 0)) throw new Error("a moment is naught or more seconds after the start");
  const t = times(s);
  let at = atS;
  if (at < t.dip_s + t.brake_s) return onTheWayDown(s, t, at);
  at -= t.dip_s + t.brake_s;
  const parts: [typeof pushing, number][] = [
    [pushing, t.push_s],
    [flying, t.flight_s],
    [landingMoment, t.landing_s],
    [standingUp, t.rise_s],
  ];
  for (const [part, lasts] of parts) {
    if (at < lasts) return part(s, t, at);
    at -= lasts;
  }
  return { part: "stand", share: 1, speed_m_s: 0, height_m: 0, feet_m: 0 };
}

export function figures(s: Setup): ForceplateFigures {
  const t = times(s);
  const [, up] = push(s);
  const down = touchdown(s);
  const [, q] = landing(s);
  const top = Math.acos(-1 / (Math.PI * q)) / Math.PI;
  const contact = t.dip_s + t.brake_s + t.push_s;
  const total = contact + t.flight_s + t.landing_s + t.rise_s;
  const n = END_POWER;
  const area =
    (t.dip_s * (1 + s.least)) / 2 +
    (t.brake_s * (s.least + s.most)) / 2 +
    (t.push_s * s.most * n) / (n + 1) +
    t.landing_s * (0.5 + (2 * q) / Math.PI) +
    t.rise_s;
  return {
    least_kg: s.mass_kg * s.least,
    most_kg: s.mass_kg * s.most,
    landing_kg: s.mass_kg * (top + q * Math.sin(Math.PI * top)),
    takeoff_m_s: up,
    height_m: (up * up) / (2 * G),
    clock_m: (G * t.flight_s ** 2) / 8,
    contact_s: contact,
    last_s: t.push_s * (1 - (1 - 1 / s.most) ** (1 / n)),
    flight_s: t.flight_s,
    total_s: total,
    push_ns: s.mass_kg * up,
    flight_ns: -s.mass_kg * G * t.flight_s,
    landing_ns: s.mass_kg * down,
    mean_kg: (s.mass_kg * area) / total,
  };
}
