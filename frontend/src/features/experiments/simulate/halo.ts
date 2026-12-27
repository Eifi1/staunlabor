/**
 * The ring round the Sun, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/ice_halo.py`: six-sided
 * crystals of ice as prisms of 60 degrees, how far each turns the light, and where in the sky it glints. Held to it by
 * `simulate.test.ts`.
 *
 * Why here: the crystal turns under a finger, and thousands of glints are drawn anew for every height of the Sun. A change to the model
 * is made in Python first.
 */

export type Kind = "tumbling" | "flat";

const WEDGE_DEG = 60.0;
const FROM_NM = 400.0;
const STEP_NM = 10.0;
const ICE_INDEX: readonly number[] = [
  1.3194, 1.3185, 1.3177, 1.317, 1.3163, 1.3157, 1.3151, 1.3145, 1.314, 1.3135, 1.313, 1.3126, 1.3121, 1.3117, 1.3114,
  1.311, 1.3106, 1.3103, 1.31, 1.3097, 1.3094, 1.3091, 1.3088, 1.3085, 1.3083, 1.308, 1.3078, 1.3076, 1.3073, 1.3071,
  1.3069,
];
export const INCIDENCE_DEG = [0.0, 89.0] as const;
export const SUN_DEG = [0.0, 70.0] as const;
export const SEEN_NM = [400.0, 700.0] as const;
const NEAR_DEG = 3.0;
const LITTLE_DEG = 1.0;
const TILTS = 60;
const TURNS = 180;
export const MOST_GLINTS = 3000;
const MOST_TRIES = 300_000;

/** The engine's `Setup`. */
export interface Setup {
  kind: Kind;
  incidence_deg: number;
  sun_deg: number;
  nm: number;
}

/** The engine's `HaloFigures`. */
export interface HaloFigures {
  index: number;
  tilt_deg: number;
  bravais: number;
  inside_deg: number;
  onward_deg: number;
  leaves_deg: number | null;
  away_deg: number | null;
  share: number;
  first_deg: number | null;
  steady_deg: number | null;
  nearest_deg: number | null;
  farthest_deg: number | null;
  red_deg: number | null;
  violet_deg: number | null;
  little_deg: [number, number] | null;
  near: number | null;
  highest_deg: number;
}

/** A crystal seen glinting: where it stands from the Sun, degrees, and in which colour. */
export interface Glint {
  right_deg: number;
  up_deg: number;
  nm: number;
}

const radians = (deg: number) => deg * (Math.PI / 180);
const degrees = (rad: number) => rad * (180 / Math.PI);
const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;

function check(setup: Setup): void {
  if (setup.kind !== "tumbling" && setup.kind !== "flat") throw new RangeError("the crystals fall tumbling or flat");
  if (!within(setup.incidence_deg, INCIDENCE_DEG)) throw new RangeError("the light meets the face at 0 to 89 degrees");
  if (!within(setup.sun_deg, SUN_DEG)) throw new RangeError("the Sun stands 0 to 70 degrees high");
  if (!within(setup.nm, SEEN_NM)) throw new RangeError("the wavelength is 400 to 700 nm");
}

/** The index of ice at a wavelength. */
export function indexAt(nm: number): number {
  const at = (nm - FROM_NM) / STEP_NM;
  const k = Math.min(Math.trunc(at), ICE_INDEX.length - 2);
  return ICE_INDEX[k] + (at - k) * (ICE_INDEX[k + 1] - ICE_INDEX[k]);
}

function bravais(index: number, tiltDeg: number): number {
  const tilt = radians(tiltDeg);
  return Math.sqrt(index ** 2 - Math.sin(tilt) ** 2) / Math.cos(tilt);
}

/** The angle behind the second face, seen along the axis; none where all the light is reflected there. */
export function leaves(index: number, incidenceDeg: number): number | null {
  const inside = Math.asin(Math.sin(radians(incidenceDeg)) / index);
  const sine = index * Math.sin(radians(WEDGE_DEG) - inside);
  return sine <= 1 ? degrees(Math.asin(sine)) : null;
}

function away(turnedDeg: number, tiltDeg: number): number {
  return 2 * degrees(Math.asin(Math.cos(radians(tiltDeg)) * Math.sin(radians(turnedDeg) / 2)));
}

function nearest(index: number, tiltDeg: number): number | null {
  const sine = bravais(index, tiltDeg) * Math.sin(radians(WEDGE_DEG / 2));
  return sine <= 1 ? away(2 * degrees(Math.asin(sine)) - WEDGE_DEG, tiltDeg) : null;
}

function met(index: number, incidenceDeg: number): number {
  const inside = Math.asin(Math.sin(radians(incidenceDeg)) / index);
  const narrower = Math.cos(radians(WEDGE_DEG) - inside) / Math.cos(inside);
  return narrower <= 1 ? 2 * narrower - 1 : 2 - narrower;
}

/** How far from the Sun a crystal so placed glints, and how much light it sends for its size; none if nothing leaves. */
function sent(index: number, tiltDeg: number, incidenceDeg: number): [number, number] | null {
  const seen = bravais(index, tiltDeg);
  const out = leaves(seen, incidenceDeg);
  if (out === null) return null;
  const light = Math.cos(radians(tiltDeg)) * Math.cos(radians(incidenceDeg)) * met(seen, incidenceDeg);
  return [away(incidenceDeg + out - WEDGE_DEG, tiltDeg), light];
}

function tilts(setup: Setup): number[] {
  if (setup.kind === "flat") return [setup.sun_deg];
  return Array.from({ length: TILTS }, (_, k) => degrees(Math.asin((k + 0.5) / TILTS)));
}

function nearShare(setup: Setup, index: number, edgeDeg: number): number {
  let close = 0;
  let total = 0;
  for (const tilt of tilts(setup)) {
    for (let k = 0; k < TURNS; k++) {
      const one = sent(index, tilt, ((k + 0.5) * 90) / TURNS);
      if (one === null) continue;
      total += one[1];
      if (one[0] <= edgeDeg + NEAR_DEG) close += one[1];
    }
  }
  return close / total;
}

function little(index: number, tiltDeg: number, steadyDeg: number, edgeDeg: number): [number, number] {
  let low = leaves(index, 90) ?? 0;
  let high = steadyDeg;
  for (let k = 0; k < 50; k++) {
    const middle = (low + high) / 2;
    const out = leaves(index, middle);
    if (out === null || away(middle + out - WEDGE_DEG, tiltDeg) > edgeDeg + LITTLE_DEG) low = middle;
    else high = middle;
  }
  return [high, leaves(index, high) ?? 90];
}

export function figures(setup: Setup): HaloFigures {
  check(setup);
  const flat = setup.kind === "flat";
  const index = indexAt(setup.nm);
  const tilt = flat ? setup.sun_deg : 0;
  const seen = bravais(index, tilt);
  const inside = degrees(Math.asin(Math.sin(radians(setup.incidence_deg)) / seen));
  const out = leaves(seen, setup.incidence_deg);
  const edge = nearest(index, tilt);
  const steady = edge === null ? null : degrees(Math.asin(seen / 2));
  const grazing = edge === null ? null : leaves(seen, 90);
  let farthest: number | null = 2 * degrees(Math.asin(Math.sqrt(index ** 2 - 1) / 2));
  if (flat) farthest = grazing === null ? null : away(90 + grazing - WEDGE_DEG, tilt);
  return {
    index,
    tilt_deg: tilt,
    bravais: seen,
    inside_deg: inside,
    onward_deg: WEDGE_DEG - inside,
    leaves_deg: out,
    away_deg: out === null ? null : away(setup.incidence_deg + out - WEDGE_DEG, tilt),
    share: out === null ? 0 : met(seen, setup.incidence_deg),
    first_deg: grazing,
    steady_deg: steady,
    nearest_deg: edge,
    farthest_deg: farthest,
    red_deg: nearest(indexAt(SEEN_NM[1]), tilt),
    violet_deg: nearest(indexAt(SEEN_NM[0]), tilt),
    little_deg: edge === null || steady === null ? null : little(seen, tilt, steady, edge),
    near: edge === null ? null : nearShare(setup, index, edge),
    highest_deg: degrees(Math.acos(Math.sqrt((index ** 2 - 1) / 3))),
  };
}

/** Where a point of the sky stands from the Sun, right and up, degrees: its angle from the Sun, in the direction it is seen in. */
export function place(sunDeg: number, heightDeg: number, asideDeg: number): [number, number] {
  const [sun, height, aside] = [radians(sunDeg), radians(heightDeg), radians(asideDeg)];
  const right = Math.cos(height) * Math.sin(aside);
  const up = Math.sin(height) * Math.cos(sun) - Math.cos(height) * Math.sin(sun) * Math.cos(aside);
  const ahead = Math.sin(height) * Math.sin(sun) + Math.cos(height) * Math.cos(sun) * Math.cos(aside);
  const far = Math.hypot(right, up);
  const scale = far > 0 ? degrees(Math.atan2(far, ahead)) / far : 0;
  return [right * scale, up * scale];
}

/** The site's generator, mulberry32: numbers from 0 to 1. */
function mulberry(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The crystals an eye sees glinting, one by one, each in one colour drawn evenly from 400 to 700 nm. */
export function glints(kind: Kind, sunDeg: number, seed: number, count: number): Glint[] {
  check({ kind, incidence_deg: 0, sun_deg: sunDeg, nm: SEEN_NM[0] });
  if (!within(count, [0, MOST_GLINTS])) throw new RangeError("at most 3000 crystals are drawn");
  const found: Glint[] = [];
  const draw = mulberry(seed);
  if (kind === "flat" && nearest(indexAt(SEEN_NM[1]), sunDeg) === null) return found;
  for (let tried = 0; tried < MOST_TRIES && found.length < count; tried++) {
    const nm = SEEN_NM[0] + draw() * (SEEN_NM[1] - SEEN_NM[0]);
    const chance = degrees(Math.asin(draw()));
    const [incidence, kept, way] = [90 * draw(), draw(), draw()];
    const tilt = kind === "flat" ? sunDeg : chance;
    const one = sent(indexAt(nm), tilt, incidence);
    if (one === null || kept >= one[1]) continue;
    if (kind === "tumbling") {
      const turn = 2 * Math.PI * way;
      found.push({ right_deg: one[0] * Math.cos(turn), up_deg: one[0] * Math.sin(turn), nm });
    } else {
      const out = leaves(bravais(indexAt(nm), tilt), incidence) ?? 0;
      const [right, up] = place(sunDeg, sunDeg, (way < 0.5 ? 1 : -1) * (incidence + out - WEDGE_DEG));
      found.push({ right_deg: right, up_deg: up, nm });
    }
  }
  return found;
}
