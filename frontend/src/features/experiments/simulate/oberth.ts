/**
 * Fire where it is fastest, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/oberth_effect.py` — the fall towards the planet on a parabola, one short push, the
 * hyperbola after it, the speed left far away, and what probe and gas each get of the energy — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the paths and the chart follow the sliders, the flight runs frame by frame. No time loop: every moment is
 * worked out for itself. A change to the model is made in Python first.
 */

export type Planet = "earth" | "jupiter";

/** GM, km³/s²; the radius at the equator, km; the closest distance of the fall from the centre, km. */
export const PLANETS: Record<Planet, readonly [number, number, number]> = {
  earth: [398_600.4418, 6378.1, 6678.1],
  jupiter: [126.687e6, 71_492, 101_350],
};
const JET_KM_S = 4.44;
/** What the visitor may set: the wait after the closest moment, minutes, and the push, km/s. */
export const MOST_WAIT_MIN = 240;
export const PUSHES_KM_S: readonly [number, number] = [0.5, 6];

/** The engine's `Setup`. */
export interface Setup {
  planet: Planet;
  wait_min: number;
  push_km_s: number;
}

/** The engine's `Moment`: km from the planet's centre, km/s. */
export interface Moment {
  x_km: number;
  y_km: number;
  vx_km_s: number;
  vy_km_s: number;
}

/** The engine's `Account`: one place to fire. */
export interface Account {
  speed_km_s: number;
  far_km_s: number;
  times: number;
  probe_mj: number;
  gas_mj: number;
}

/** The engine's `OberthFigures`. */
export interface OberthFigures {
  deep: Account;
  late: Account;
  free: Account;
  burn_radii: number;
  ahead_radii: number;
  fuel_kg: number;
  released_mj: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(setup: Setup): void {
  if (!Object.hasOwn(PLANETS, setup.planet)) throw new Error("the planet is the earth or jupiter");
  if (!(setup.wait_min >= 0 && setup.wait_min <= MOST_WAIT_MIN)) {
    throw new Error(`the engine waits 0 to ${MOST_WAIT_MIN} minutes`);
  }
  if (!(setup.push_km_s >= PUSHES_KM_S[0] && setup.push_km_s <= PUSHES_KM_S[1])) {
    throw new Error(`the push is ${PUSHES_KM_S[0]} to ${PUSHES_KM_S[1]} km/s`);
  }
}

/** The parabola, `t` seconds after the closest moment, the engine still off. */
function falling(planet: Planet, t: number): Moment {
  const [gm, , q] = PLANETS[planet];
  const d = 2 * Math.sinh(Math.asinh((1.5 * t) / Math.sqrt((2 * q * q * q) / gm)) / 3);
  const wide = Math.sqrt(1 + d * d);
  const v = Math.sqrt((2 * gm) / q) / wide;
  return { x_km: q * (1 - d * d), y_km: 2 * q * d, vx_km_s: (-v * d) / wide, vy_km_s: v / wide };
}

/** `H` with `e·sinh H − H = mean`, by Newton's method from above the root. */
function hyperbolic(e: number, mean: number): number {
  let h = Math.cbrt(6 * mean);
  for (let i = 0; i < 60; i += 1) {
    const step = (e * Math.sinh(h) - h - mean) / (e * Math.cosh(h) - 1);
    h -= step;
    if (Math.abs(step) < 1e-14 * h) break;
  }
  return h;
}

/** The probe `t` seconds after the closest moment, its engine fired `wait_min` after it. */
export function at(setup: Setup, t: number): Moment {
  check(setup);
  const burn = 60 * setup.wait_min;
  if (t < burn) return falling(setup.planet, t);
  const gm = PLANETS[setup.planet][0];
  const m = falling(setup.planet, burn);
  const before = Math.hypot(m.vx_km_s, m.vy_km_s);
  const more = 1 + setup.push_km_s / before;
  const [vx, vy] = [more * m.vx_km_s, more * m.vy_km_s];
  const r = Math.hypot(m.x_km, m.y_km);
  const v = before + setup.push_km_s;
  const out = m.x_km * vx + m.y_km * vy;
  // The vector from the centre to the hyperbola's closest point, as long as e, and the axis.
  const pull = (v * v) / gm - 1 / r;
  const [ex, ey] = [pull * m.x_km - (out * vx) / gm, pull * m.y_km - (out * vy) / gm];
  const e = Math.hypot(ex, ey);
  const a = gm / (setup.push_km_s * (setup.push_km_s + 2 * before));
  const start = Math.asinh(out / (e * Math.sqrt(gm * a)));
  const n = Math.sqrt(gm / a) / a;
  const h = hyperbolic(e, e * Math.sinh(start) - start + n * (t - burn));
  const [sinh, cosh, wide] = [Math.sinh(h), Math.cosh(h), Math.sqrt(e * e - 1)];
  const [px, py] = [ex / e, ey / e];
  const [along, across] = [a * (e - cosh), a * wide * sinh];
  const pace = (a * n) / (e * cosh - 1);
  const [alongward, acrossward] = [-pace * sinh, pace * wide * cosh];
  return {
    x_km: along * px - across * py,
    y_km: along * py + across * px,
    vx_km_s: alongward * px - acrossward * py,
    vy_km_s: alongward * py + acrossward * px,
  };
}

function account(speed: number, push: number, released: number): Account {
  const far = Math.sqrt(push * (push + 2 * speed));
  const gain = push * (speed + push / 2);
  return { speed_km_s: speed, far_km_s: far, times: far / push, probe_mj: gain, gas_mj: released - gain };
}

/** The page's numbers for one setup. */
export function figures(setup: Setup): OberthFigures {
  check(setup);
  const [gm, radius, closest] = PLANETS[setup.planet];
  const { push_km_s: push } = setup;
  const wait = 60 * setup.wait_min;
  const fuel = Math.expm1(push / JET_KM_S);
  const released = (fuel * JET_KM_S * JET_KM_S) / 2;
  const burn = falling(setup.planet, wait);
  const other = at({ ...setup, wait_min: 0 }, wait);
  const distance = Math.hypot(burn.x_km, burn.y_km);
  return {
    deep: account(Math.sqrt((2 * gm) / closest), push, released),
    late: account(Math.sqrt((2 * gm) / distance), push, released),
    free: account(0, push, released),
    burn_radii: distance / radius,
    ahead_radii: Math.hypot(other.x_km, other.y_km) / radius,
    fuel_kg: fuel,
    released_mj: released,
  };
}
