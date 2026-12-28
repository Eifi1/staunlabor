/** Where the jumper is between two steps of the flight: the page's clock runs with the screen, the port in steps of 0.02 s. */

import type { Moment } from "./simulate/skijump";

/** The flight `way` at `clock`, s, straight between its moments; before it the first, after it the last. */
export function momentAt(way: readonly Moment[], clock: number): Moment {
  const next = way.findIndex((moment) => moment.t_s >= clock);
  if (next === 0) return way[0];
  if (next < 0) return way[way.length - 1];
  const [a, b] = [way[next - 1], way[next]];
  const share = (clock - a.t_s) / (b.t_s - a.t_s);
  const mix = (key: keyof Moment) => a[key] + share * (b[key] - a[key]);
  return {
    t_s: clock,
    x_m: mix("x_m"),
    z_m: mix("z_m"),
    speed_m_s: mix("speed_m_s"),
    path_deg: mix("path_deg"),
    over_m: mix("over_m"),
  };
}
