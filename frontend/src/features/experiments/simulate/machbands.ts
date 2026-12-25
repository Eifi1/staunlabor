/**
 * The stripes nobody drew, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/mach_bands.py` — the picture's light, what one
 * subtraction and Kingdom's nine filters make of it, how high each draws the bright band, the
 * curves across the picture and the chart over the ramp's width — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the visitor moves the ramp and the meter, and picture and curves follow at once.
 * Closed forms, no time loop. Not ported: Geier and Hudák's counts, which only the text names.
 * A change to the model is made in Python first.
 */

import { erf } from "./hermann";

export const LOW = 0.1;
export const HIGH = 0.7;
export const RAMP_MAX = 0.6;
export const SHARE_MAX = 0.5;
export const REACH_MIN = 0.005;
export const REACH_MAX = 0.04;
const FILTERS = 9;
const NARROWEST = 0.007;
const EVENING = 0.5;
const WIDTHS = Array.from({ length: FILTERS }, (_, i) => NARROWEST * 2 ** i);
const BEYOND = 0.1;
const BAND_STEPS = 100;
const PLACES = 400;
const RAMPS = Array.from({ length: 61 }, (_, i) => i / 100);

/** The engine's `Picture`: the ramp's width, the share taken off, the surround's spread. */
export interface Picture {
  ramp: number;
  share: number;
  reach: number;
}

/** The engine's `MachbandsFigures`. */
export interface MachbandsFigures {
  light: number;
  level: number;
  subtraction: number;
  evened: number;
  band_subtraction: number;
  band_evened: number;
}

/** The engine's `Picture.__post_init__`: the same bounds, the same refusals. */
function checkPicture(p: Picture): void {
  if (!(p.ramp >= 0 && p.ramp <= RAMP_MAX)) throw new Error("the ramp takes 0 to 0.6 of the picture");
  if (!(p.share >= 0 && p.share <= SHARE_MAX)) throw new Error("the share taken off is 0 to 0.5");
  if (!(p.reach >= REACH_MIN && p.reach <= REACH_MAX)) {
    throw new Error("the surround reaches over 0.005 to 0.04 of the picture");
  }
}

const bell = (u: number) => Math.exp((-u * u) / 2);

/** The picture's light at a place from 0 to 1, a share of white's. */
export function lightAt(ramp: number, place: number): number {
  const x = place - 0.5;
  if (Math.abs(x) >= ramp / 2) {
    if (x === 0) return (LOW + HIGH) / 2;
    return x > 0 ? HIGH : LOW;
  }
  return LOW + (HIGH - LOW) * (x / ramp + 0.5);
}

/** The grey from 0 to 255 that gives this light on a screen (sRGB). */
export function levelOf(light: number): number {
  if (!(light >= 0 && light <= 1)) throw new Error("light is 0 to 1 of white's");
  const c = light <= 0.0031308 ? 12.92 * light : 1.055 * light ** (1 / 2.4) - 0.055;
  return Math.floor(255 * c + 0.5);
}

/** The bell-weighted mean of a slope of 1 that begins at 0. */
function climbed(x: number, reach: number): number {
  const u = x / reach;
  return (x * (1 + erf(u / Math.sqrt(2)))) / 2 + (reach * bell(u)) / Math.sqrt(2 * Math.PI);
}

function meanAbout(p: Picture, place: number): number {
  const x = place - 0.5;
  const half = p.ramp / 2;
  const risen =
    p.ramp === 0
      ? (1 + erf(x / (p.reach * Math.sqrt(2)))) / 2
      : (climbed(x + half, p.reach) - climbed(x - half, p.reach)) / p.ramp;
  return LOW + (HIGH - LOW) * risen;
}

const lessSurround = (p: Picture, light: number, place: number) =>
  (light - p.share * meanAbout(p, place)) / (1 - p.share);

const reading = (p: Picture, place: number) => lessSurround(p, lightAt(p.ramp, place), place);

/** What Kingdom's filter of this width answers at a place, for a picture that rises by 1. */
function answer(ramp: number, width: number, place: number): number {
  const x = place - 0.5;
  if (ramp === 0) return (x / width) * bell(x / width);
  const half = ramp / 2;
  return (width / ramp) * (bell((x - half) / width) - bell((x + half) / width));
}

function peak(ramp: number, width: number): number {
  const half = ramp / 2;
  let low = half;
  let high = half + width;
  if (ramp > 0) {
    for (let i = 0; i < 60; i++) {
      const x = (low + high) / 2;
      const above = (x + half) / width;
      const below = (x - half) / width;
      if (above * bell(above) > below * bell(below)) low = x;
      else high = x;
    }
  }
  return answer(ramp, width, 0.5 + high);
}

/** What each filter's answer is multiplied by. */
function gains(ramp: number): number[] {
  const peaks = WIDTHS.map((width) => peak(ramp, width));
  const mean = peaks.reduce((sum, a) => sum + a, 0) / FILTERS;
  return peaks.map((a) => (1 + EVENING) / (1 + (EVENING * a) / mean));
}

/** What the nine filters, evened out by `weights`, make of a place, as light. */
function evened(ramp: number, weights: readonly number[], place: number): number {
  const total = WIDTHS.reduce((sum, width, i) => sum + weights[i] * answer(ramp, width, place), 0);
  return (LOW + HIGH) / 2 + (((HIGH - LOW) * Math.log(2)) / Math.sqrt(2 * Math.PI)) * total;
}

function bandSubtraction(p: Picture): number {
  const top = 0.5 + p.ramp / 2;
  return (lessSurround(p, HIGH, top) - reading(p, top + BEYOND)) / (HIGH - LOW);
}

function bandEvened(ramp: number): number {
  const weights = gains(ramp);
  const top = 0.5 + ramp / 2;
  const beyond = Array.from({ length: BAND_STEPS + 1 }, (_, i) =>
    evened(ramp, weights, top + (BEYOND * i) / BAND_STEPS),
  );
  return (Math.max(...beyond) - beyond[BAND_STEPS]) / (HIGH - LOW);
}

export function figures(p: Picture, place: number): MachbandsFigures {
  checkPicture(p);
  if (!(place >= 0 && place <= 1)) throw new Error("the meter stands on the picture, 0 to 1");
  const light = lightAt(p.ramp, place);
  return {
    light,
    level: levelOf(light),
    subtraction: reading(p, place),
    evened: evened(p.ramp, gains(p.ramp), place),
    band_subtraction: bandSubtraction(p),
    band_evened: bandEvened(p.ramp),
  };
}

/** Across the picture: the place, the light, one subtraction's reading, the nine filters'. */
export function profile(p: Picture): [number, number, number, number][] {
  checkPicture(p);
  const weights = gains(p.ramp);
  return Array.from({ length: PLACES + 1 }, (_, i) => {
    const x = i / PLACES;
    return [x, lightAt(p.ramp, x), reading(p, x), evened(p.ramp, weights, x)];
  });
}

/** The ramp's width and the band's height by each calculation. */
export function byRamp(p: Picture): [number, number, number][] {
  checkPicture(p);
  return RAMPS.map((ramp) => [ramp, bandSubtraction({ ...p, ramp }), bandEvened(ramp)]);
}
