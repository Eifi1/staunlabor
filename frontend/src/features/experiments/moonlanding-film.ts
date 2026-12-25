/**
 * What is seen when on the page of the lander that brakes until its tank is empty: the planned flight in real time, but a
 * long leg (sinking at 1 m/s takes a minute and more) runs faster, by a whole number the drawing names.
 */

import type { Leg } from "./simulate/moonlanding";

/** The longest a leg may take on the screen, s. */
const LONGEST_S = { off: 12, full: 12, hold: 6 } as const;

export interface Film {
  /** How long the whole flight takes on the screen, s. */
  length: number;
  /** Each leg's start on the screen and in the flight, and how many times faster than real it runs. */
  scenes: { from: number; t_s: number; rate: number }[];
}

export function filmOf(legs: Leg[]): Film {
  let length = 0;
  const scenes = legs.map((leg) => {
    const rate = Math.max(1, Math.ceil(leg.lasts_s / LONGEST_S[leg.engine]));
    const scene = { from: length, t_s: leg.start.t_s, rate };
    length += leg.lasts_s / rate;
    return scene;
  });
  return { length, scenes };
}

/** The flight's time at `clock` on the screen, and how many times faster than real it runs there. */
export function flightAt(film: Film, clock: number): { t_s: number; rate: number } {
  if (clock >= film.length) return { t_s: Number.POSITIVE_INFINITY, rate: 1 };
  const scene = film.scenes.filter((s) => s.from <= clock).pop() ?? film.scenes[0];
  return { t_s: scene.t_s + (clock - scene.from) * scene.rate, rate: scene.rate };
}
