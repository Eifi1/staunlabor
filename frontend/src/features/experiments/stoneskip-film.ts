/**
 * The throw as it is shown: each touch drawn out, since it lasts only a few milliseconds, the flights at half speed.
 * Drawing only: every number in it is the port's (`simulate/stoneskip.ts`); between two touches the stone flies the
 * parabola from the speeds the port gives.
 */

import { G, type Flight, type Touch } from "./simulate/stoneskip";

/** How many times slower than life: in the water, where no touch takes longer than `TOUCH_S`, and in the air. */
const WATER_SLOWER = 25;
const AIR_SLOWER = 2;
const TOUCH_S = 1.2;
/** How long the stone is seen coming, s of the flight; how long it topples and how long a whole throw takes at most,
 *  s of the film. */
const COMING_S = 0.06;
const TOPPLE_S = 1;
const LONGEST_S = 14;

interface Scene {
  kind: "coming" | "water" | "air" | "topples";
  touch: Touch;
  /** Counted from naught. */
  index: number;
  /** How long it is in life and in the film, s. */
  lasts: number;
  shown: number;
}

export interface Film {
  scenes: readonly Scene[];
  /** s of the film. */
  length: number;
  /** The highest point, m above the water. */
  top: number;
}

/** What the drawing shows at a moment. */
export interface Moment {
  /** The rear edge: metres on from the first touch, and above the water. */
  x: number;
  z: number;
  /** The water's force over the weight. */
  load: number;
  inWater: boolean;
  /** Which touch it is in or after, from naught, and how often it has left the water. */
  touch: number;
  skips: number;
  /** How far it has toppled, naught to one. */
  toppled: number;
}

const flight = (touch: Touch) => (2 * touch.up_m_s) / G;
/** Where the stone was `ago` seconds before it touched the water for the first time. */
const before = (touch: Touch, ago: number) => touch.down_m_s * ago - (G * ago * ago) / 2;

export function filmOf({ touches, ending }: Flight): Film {
  const last = touches.length - 1;
  const first = touches[0];
  const coming = Math.min(COMING_S, first.down_m_s / G);
  const scenes: Scene[] = [
    { kind: "coming", touch: first, index: 0, lasts: coming, shown: Math.max(0.4, coming * WATER_SLOWER) },
  ];
  touches.forEach((touch, index) => {
    if (index === last && ending === "topples") {
      scenes.push({ kind: "topples", touch, index, lasts: TOPPLE_S, shown: TOPPLE_S });
      return;
    }
    scenes.push({
      kind: "water",
      touch,
      index,
      lasts: touch.lasts_s,
      shown: Math.min(TOUCH_S, touch.lasts_s * WATER_SLOWER),
    });
    if (touch.out) scenes.push({ kind: "air", touch, index, lasts: flight(touch), shown: flight(touch) * AIR_SLOWER });
  });
  const whole = scenes.reduce((sum, scene) => sum + scene.shown, 0);
  const faster = Math.min(1, LONGEST_S / whole);
  const top = touches.reduce(
    (most, touch) => (touch.out ? Math.max(most, touch.up_m_s ** 2 / (2 * G)) : most),
    before(first, coming),
  );
  return { scenes: scenes.map((scene) => ({ ...scene, shown: scene.shown * faster })), length: whole * faster, top };
}

/** A touch at `t` seconds, straight between the points the port keeps. */
function inTouch(touch: Touch, t: number) {
  const { points } = touch;
  const next = points.findIndex((point) => point[0] >= t);
  if (next <= 0) return next === 0 ? points[0] : points[points.length - 1];
  const [a, b] = [points[next - 1], points[next]];
  const part = (t - a[0]) / (b[0] - a[0]);
  return a.map((value, k) => value + part * (b[k] - value));
}

/** What a scene shows once `share` of it has passed. */
function momentIn({ kind, touch, index, lasts }: Scene, share: number): Moment {
  const t = share * lasts;
  const at = { x: touch.at_m, z: 0, load: 0, inWater: false, touch: index, skips: index, toppled: 0 };
  if (kind === "coming") {
    const ago = lasts - t;
    return { ...at, x: -touch.forward_m_s * ago, z: before(touch, ago) };
  }
  if (kind === "topples") return { ...at, inWater: true, toppled: share };
  if (kind === "water") {
    const [, x, z, load] = inTouch(touch, t);
    return { ...at, x: touch.at_m + x, z, load, inWater: true };
  }
  const z = touch.up_m_s * t - (G * t * t) / 2;
  return { ...at, x: touch.at_m + touch.covers_m + touch.forward_out_m_s * t, z, skips: index + 1 };
}

export function momentAt(film: Film, clock: number): Moment {
  let left = clock;
  for (const scene of film.scenes) {
    if (left < scene.shown) return momentIn(scene, left / scene.shown);
    left -= scene.shown;
  }
  return momentIn(film.scenes[film.scenes.length - 1], 1);
}

/** Points on an arc of the flight, ends included. */
const ARC = Array.from({ length: 17 }, (_, k) => k / 16);

/** The rear edge's way up to `clock`, metres on and up. */
export function wayTo(film: Film, clock: number): (readonly [number, number])[] {
  const way: (readonly [number, number])[] = [];
  let left = clock;
  for (const scene of film.scenes) {
    const share = Math.min(1, Math.max(0, left) / scene.shown);
    for (const part of ARC) {
      const { x, z } = momentIn(scene, part * share);
      way.push([x, z]);
    }
    left -= scene.shown;
    if (left <= 0) break;
  }
  return way;
}
