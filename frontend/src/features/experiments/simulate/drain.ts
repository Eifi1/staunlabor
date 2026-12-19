/**
 * The bathtub vortex, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/bathtub.py` — the swirl as a
 * circulation, Odgaard's eddy viscosity and pull, Burgers' core and speed, the
 * exponential integral and the surface's tail, the funnel's depth, the outflow
 * that takes it to the floor, the fastest water, the core's turns and the
 * bucket's dip — held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns the outflow and the swirl, and the funnel, its
 * dots going round and the chart of the speeds follow at once. Closed forms, no
 * time loop; the dots' angles are the drawing's, advanced by `v(r)/r` a frame.
 * Not ported: the exhibit's vessel, which the page takes from the defaults. A
 * change to the model is made in Python first.
 */

export const G = 9.80665;
export const WATER_PA_S = 1.0016e-3;
export const WATER_KG_M3 = 998.2;
export const NU = WATER_PA_S / WATER_KG_M3;
export const EDDY_K = 6e-5;
export const VESSEL_M = 0.15;
export const L_MIN = 1e-3 / 60;
export const OUTFLOW_L_MIN = [0.1, 200.0] as const;
export const SWIRL_M_S = [0.0, 1.0] as const;
export const DRAIN_M = [0.005, 0.1] as const;
export const DEPTH_M = [0.05, 2.0] as const;

const EULER = 0.5772156649015329;

/** `x*` with `1 + 2x* = e^(x*)`: Newton's method from 1.25, as the engine. */
function fastestX(): number {
  let x = 1.25;
  for (let i = 0; i < 50; i++) {
    const step = (Math.exp(x) - 1 - 2 * x) / (Math.exp(x) - 2);
    x -= step;
    if (Math.abs(step) < 1e-15) break;
  }
  return x;
}

export const FASTEST = Math.sqrt(fastestX());

/** The engine's `Drain`: the outflow in litres a minute, the swirl along the wall, the drain across, the depth. */
export interface Drain {
  outflow_l_min: number;
  swirl_m_s: number;
  drain_m: number;
  depth_m: number;
}

/** The engine's `DrainFigures`. */
export interface DrainFigures {
  circulation_m2_s: number;
  eddy_m2_s: number;
  strain_s: number;
  core_m: number;
  funnel_m: number;
  reaches_drain: boolean;
  critical_l_min: number | null;
  fastest_r_m: number;
  fastest_m_s: number;
  spin_hz: number;
  drain_speed_m_s: number;
  most_l_min: number;
  bucket_m: number;
}

const finite = (x: number) => Number.isFinite(x);
const within = (x: number, [low, high]: readonly [number, number]) => finite(x) && x >= low && x <= high;

/** The engine's `Drain.__post_init__`: the same bounds, the same refusals. */
export function checkDrain(d: Drain): void {
  const [low, high] = OUTFLOW_L_MIN;
  if (!within(d.outflow_l_min, OUTFLOW_L_MIN)) throw new Error(`the outflow is ${low} to ${high} litres a minute`);
  if (!within(d.swirl_m_s, SWIRL_M_S)) throw new Error("the water goes round at naught to 1 m/s along the wall");
  if (!within(d.drain_m, DRAIN_M)) throw new Error("the drain is 5 mm to 10 cm across");
  if (!within(d.depth_m, DEPTH_M)) throw new Error("the water is 5 cm to 2 m deep");
  if (drainSpeedMS(d) > freeFallMS(d)) {
    throw new Error("more flows out than the drain takes in free fall from the surface");
  }
}

export function drainSpeedMS(d: Drain): number {
  return (4 * d.outflow_l_min * L_MIN) / (Math.PI * d.drain_m ** 2);
}

export function freeFallMS(d: Drain): number {
  return Math.sqrt(2 * G * d.depth_m);
}

/** The outflow at which the drain's mean speed is free fall's: the most that can flow out, litres a minute. */
export function mostLMin(d: Drain): number {
  return (freeFallMS(d) * Math.PI * d.drain_m ** 2) / 4 / L_MIN;
}

export function circulationM2S(d: Drain): number {
  return 2 * Math.PI * VESSEL_M * d.swirl_m_s;
}

export function eddyM2S(d: Drain): number {
  return NU + EDDY_K * circulationM2S(d);
}

export function strainS(d: Drain): number {
  return (2 * d.outflow_l_min * L_MIN) / (Math.PI * d.drain_m ** 2 * d.depth_m);
}

export function coreM(d: Drain): number {
  return Math.sqrt((2 * eddyM2S(d)) / strainS(d));
}

/** Burgers' vortex: how fast the water goes round `rM` from the axis. */
export function speedMS(d: Drain, rM: number): number {
  if (!(finite(rM) && rM >= 0)) throw new Error("a radius is naught or more");
  if (rM === 0) return 0;
  const c = coreM(d);
  return (circulationM2S(d) / (2 * Math.PI * rM)) * -Math.expm1(-((rM / c) ** 2));
}

/** The exponential integral E₁(x) for x > 0: its series up to 1, its continued fraction beyond. */
export function e1(x: number): number {
  if (!(finite(x) && x > 0)) throw new Error("E₁ is taken of a positive number");
  if (x <= 1) {
    let total = 0;
    let term = 1;
    for (let n = 1; n < 80; n++) {
      term *= -x / n;
      total -= term / n;
      if (Math.abs(term / n) < 1e-17 * Math.abs(total)) break;
    }
    return -EULER - Math.log(x) + total;
  }
  let b = x + 1;
  let c = 1e300;
  let dd = 1 / b;
  let h = dd;
  for (let i = 1; i < 1000; i++) {
    const a = -i * i;
    b += 2;
    dd = 1 / (a * dd + b);
    c = b + a / c;
    const step = c * dd;
    h *= step;
    if (Math.abs(step - 1) < 1e-16) break;
  }
  return h * Math.exp(-x);
}

/** `J(x) = (1 − e^(−x))²/x + 2·(E₁(x) − E₁(2x))`: the funnel's dip `x = r²/c²` out, `2 ln 2` on the axis. */
export function tail(x: number): number {
  if (!(finite(x) && x >= 0)) throw new Error("the tail is taken from naught or more");
  if (x === 0) return 2 * Math.log(2);
  return Math.expm1(-x) ** 2 / x + 2 * (e1(x) - e1(2 * x));
}

/** How far the surface `rM` from the axis lies below the level far out. */
export function dipM(d: Drain, rM: number): number {
  if (!(finite(rM) && rM >= 0)) throw new Error("a radius is naught or more");
  const c = coreM(d);
  const scale = (circulationM2S(d) / (2 * Math.PI)) ** 2 / (2 * G * c ** 2);
  return scale * tail((rM / c) ** 2);
}

export function funnelM(d: Drain): number {
  return (Math.log(2) * (circulationM2S(d) / (2 * Math.PI)) ** 2) / (G * coreM(d) ** 2);
}

export function criticalLMin(d: Drain): number | null {
  const deep = funnelM(d);
  return deep === 0 ? null : (d.outflow_l_min * d.depth_m) / deep;
}

export function fastestRM(d: Drain): number {
  return FASTEST * coreM(d);
}

export function spinHz(d: Drain): number {
  return circulationM2S(d) / (4 * Math.PI ** 2 * coreM(d) ** 2);
}

export function bucketM(d: Drain): number {
  return d.swirl_m_s ** 2 / (2 * G);
}

export function figures(d: Drain): DrainFigures {
  checkDrain(d);
  const deep = funnelM(d);
  const fastest = fastestRM(d);
  return {
    circulation_m2_s: circulationM2S(d),
    eddy_m2_s: eddyM2S(d),
    strain_s: strainS(d),
    core_m: coreM(d),
    funnel_m: deep,
    reaches_drain: deep >= d.depth_m,
    critical_l_min: criticalLMin(d),
    fastest_r_m: fastest,
    fastest_m_s: speedMS(d, fastest),
    spin_hz: spinHz(d),
    drain_speed_m_s: drainSpeedMS(d),
    most_l_min: mostLMin(d),
    bucket_m: bucketM(d),
  };
}
