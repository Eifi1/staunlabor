/**
 * The course of the cellar's air while the reader changes things
 * (`experiments.radon`): legs of constant inflow and airing, each solved exactly
 * from the air it began with (`simulate/radon.ts`), so the air at any moment,
 * past ones for the chart too, is one formula and nothing adds up frame by frame.
 *
 * Apart from `radon-page.tsx`, which holds one `Course` as its state; no React here.
 */

import { OPEN_PER_H, after, start, type Air, type Cellar } from "./simulate/radon";

/** From this hour on, this cellar, beginning with this air. */
interface Leg {
  from: number;
  cellar: Cellar;
  air: Air;
}

export interface Course {
  legs: readonly Leg[];
  /** Now, in hours. */
  hours: number;
  /** The hour at which the open window goes shut again. */
  closes: number | null;
}

/** So many hours back the chart looks. */
export const WINDOW_H = 240;

/** The cellar `cellar.days` after it was full of outdoor air, its whole way there behind it. */
export function begin(cellar: Cellar): Course {
  const from = { from: 0, cellar, air: start({ ...cellar, days: 0 }) };
  return { legs: [from], hours: cellar.days * 24, closes: null };
}

/** The air at hour `h`, on the leg that ran then. */
export function airAt(course: Course, h: number): Air {
  const leg = course.legs.filter(({ from }) => from <= h).at(-1) ?? course.legs[0];
  return after(leg.cellar, leg.air, Math.max(0, h - leg.from));
}

/** From now on `cellar`: a new leg, and the legs the chart no longer reaches forgotten. */
function turned(course: Course, cellar: Cellar): Course {
  const { hours, legs } = course;
  const next = { from: hours, cellar, air: airAt(course, hours) };
  const kept = legs.filter(({ from }, i) => from < hours && (legs[i + 1]?.from ?? hours) > hours - WINDOW_H);
  return { ...course, legs: [...kept, next] };
}

/** The inflow or the leak changed; an open window stays open. */
export function changed(course: Course, cellar: Cellar): Course {
  return turned(course, course.closes === null ? cellar : { ...cellar, air_per_h: OPEN_PER_H });
}

/** The window wide open for an hour. */
export function opened(course: Course, cellar: Cellar): Course {
  return { ...turned(course, { ...cellar, air_per_h: OPEN_PER_H }), closes: course.hours + 1 };
}

/** `hours` further on; a window that is due goes shut on the way. */
export function passed(course: Course, cellar: Cellar, hours: number): Course {
  const then = course.hours + hours;
  if (course.closes === null || then < course.closes) return { ...course, hours: then };
  const shut = turned({ ...course, hours: course.closes }, cellar);
  return { ...shut, hours: then, closes: null };
}
