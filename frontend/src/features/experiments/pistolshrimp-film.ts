/**
 * What the page of the shrimp with the bang shows when, and with how many digits: apart from the drawings and the play,
 * which both need it.
 */

import type { Moment } from "./simulate/pistolshrimp";

/** As many digits as a figure needs to show three of its own, at most four after the point. */
export function digitsOf(value: number | null): number {
  const size = Math.abs(value ?? 1);
  if (size >= 100 || size === 0) return 0;
  if (size >= 10) return 1;
  if (size >= 0.1) return 2;
  return size >= 0.01 ? 3 : 4;
}

/** The snap at the share `done` of its film, between the two moments kept on either side. */
export function momentAt(moments: readonly Moment[], done: number): Moment {
  const last = moments[moments.length - 1];
  if (done >= 1) return last;
  const t = moments[0].t_s + done * (last.t_s - moments[0].t_s);
  const after = Math.max(
    1,
    moments.findIndex((m) => m.t_s > t),
  );
  const [a, b] = [moments[after - 1], moments[after]];
  const share = (t - a.t_s) / (b.t_s - a.t_s);
  const mix = (key: keyof Moment) => a[key] + share * (b[key] - a[key]);
  return {
    t_s: t,
    jet_pa: mix("jet_pa"),
    radius_m: mix("radius_m"),
    wall_m_s: mix("wall_m_s"),
    sound_pa: mix("sound_pa"),
  };
}
