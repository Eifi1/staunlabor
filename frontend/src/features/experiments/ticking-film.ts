/**
 * The flasher as it runs on the page: its state and the last seconds of its voltage, moved
 * on by the browser port (`simulate/ticking.ts`) frame by frame. Apart from the page and the
 * drawings, which both need it.
 */

import { advance, type Setup, type State } from "./simulate/ticking";

/** How much of the past the chart shows, in seconds, and the longest step between two of its points. */
export const WINDOW_S = 6;
const SLICE_S = 0.025;

/** One point of the chart: when, the voltage, whether the lamp was lit, and the pulses since the point before. */
interface Sample {
  t: number;
  volts: number;
  lit: boolean;
  pulses: number;
}

export interface Film {
  t: number;
  state: State;
  samples: Sample[];
}

/** The store empty, the lamp dark. */
export const EMPTY: Film = {
  t: 0,
  state: { volts: 0, lit: false, wait_s: 0 },
  samples: [{ t: 0, volts: 0, lit: false, pulses: 0 }],
};

/** `seconds` on, in steps short enough to draw. */
export function filmOn(setup: Setup, film: Film, seconds: number): Film {
  const steps = Math.max(1, Math.ceil(seconds / SLICE_S));
  const samples = [...film.samples];
  let { t, state } = film;
  for (let k = 0; k < steps; k += 1) {
    const later = advance(setup, state, seconds / steps);
    state = later.state;
    t += seconds / steps;
    samples.push({ t, volts: state.volts, lit: state.lit, pulses: later.answered + later.lost });
  }
  // One point older than the chart's edge stays, so that the line reaches it.
  const first = samples.findIndex((s) => s.t > t - WINDOW_S);
  return { t, state, samples: samples.slice(Math.max(0, first - 1)) };
}

/** The film a still page shows: the chart's whole width, from an empty store. */
export const filmOf = (setup: Setup): Film => filmOn(setup, EMPTY, WINDOW_S);
