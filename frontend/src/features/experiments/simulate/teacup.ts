/**
 * The tea leaves in the cup, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/tea_leaves.py` — the floor's layer in
 * the linear (Ekman) approximation, the water's turn in closed form (stirred
 * water slowing as `ω₀/(1 + t/2τ)²`, a turning cup's water following as
 * `Ω_c + (ω₀ − Ω_c)·e^(−t/τ)`), the secondary flow above the layer, and the
 * flakes, which slide with the water at their middle, slower by their friction,
 * stepped by classical Runge–Kutta — held to it by `simulate.test.ts`.
 *
 * Why here: the twin steps every flake sixty times a second while the water
 * turns, and draws the layer and the flow from the same closed forms. There is
 * no route; a change to the model is made in Python first.
 */

export const WATER_PA_S = 1.0016e-3;
export const WATER_KG_M3 = 998.2;
export const WATER_M2_S = WATER_PA_S / WATER_KG_M3;
export const CUP_RADIUS_M = 0.1;
export const SLOWEST_RPM = 10.0;
export const FASTEST_RPM = 90.0;
export const SHALLOWEST_M = 0.02;
export const DEEPEST_M = 0.2;
export const FLAKE_LIFT_M = 1e-4;
export const SLIP_M_S = 0.002;
export const FLAKE_HALF_M = 0.003;
export const FLAKES = 48;
export const MOST_FLAKES = 200;
export const SCATTER = 0.9;
export const SEED = 1926;
export const FRAME_S = 1 / 60;
export const PEAK_INFLOW = Math.exp(-Math.PI / 4) * Math.sin(Math.PI / 4);

const MASK = 0xffffffff;

/** The engine's `Cup`: how fast a stir or the cup turns, and how deep the water stands. */
export interface Cup {
  speed_rpm: number;
  depth_m: number;
}

export function makeCup(speed_rpm: number, depth_m: number): Cup {
  if (!(speed_rpm >= SLOWEST_RPM && speed_rpm <= FASTEST_RPM))
    throw new Error(`the speed lies between ${SLOWEST_RPM} and ${FASTEST_RPM} turns a minute`);
  if (!(depth_m >= SHALLOWEST_M && depth_m <= DEEPEST_M)) throw new Error("the water stands between 2 and 20 cm deep");
  return { speed_rpm, depth_m };
}

/** Turns a minute as an angular speed, rad/s. */
export const rateRadS = (speedRpm: number) => (speedRpm * 2 * Math.PI) / 60;

/** The engine's `Spin`: the cup's turn (naught while held still) and the water's at the press, rad/s. */
export interface Spin {
  cup_rad_s: number;
  water_rad_s: number;
}

export function makeSpin(cup_rad_s: number, water_rad_s: number): Spin {
  const most = rateRadS(FASTEST_RPM);
  if (!(cup_rad_s >= 0 && cup_rad_s <= most && water_rad_s >= 0 && water_rad_s <= most))
    throw new Error("the cup and the water turn between naught and the fastest the page sets");
  return { cup_rad_s, water_rad_s };
}

/** Stirred: the water at the speed set, the cup held still. */
export const stir = (cup: Cup) => makeSpin(0.0, rateRadS(cup.speed_rpm));
/** The cup turned at the speed set, the water as it turns now. */
export const turn = (cup: Cup, waterRadS: number) => makeSpin(rateRadS(cup.speed_rpm), waterRadS);
/** The cup stopped, the water as it turns now. */
export const brake = (waterRadS: number) => makeSpin(0.0, waterRadS);

/** `δ = √(ν/Ω)`, m. */
export const layerM = (rate: number) => Math.sqrt(WATER_M2_S / rate);

/** `τ = H/√(ν·Ω)`, s. */
export const spinTimeS = (depthM: number, rate: number) => depthM / Math.sqrt(WATER_M2_S * rate);

/** How fast the water turns `t` seconds after the press, rad/s. */
export function waterRate(cup: Cup, spin: Spin, t: number): number {
  if (t < 0) throw new Error("the water turns from the press on");
  if (spin.cup_rad_s === 0) {
    if (spin.water_rad_s === 0) return 0.0;
    const q = 1 + t / (2 * spinTimeS(cup.depth_m, spin.water_rad_s));
    return spin.water_rad_s / (q * q);
  }
  const lag = spin.water_rad_s - spin.cup_rad_s;
  return spin.cup_rad_s + lag * Math.exp(-t / spinTimeS(cup.depth_m, spin.cup_rad_s));
}

/** How far the water has turned `t` seconds after the press, rad. */
export function waterTurnedRad(cup: Cup, spin: Spin, t: number): number {
  if (spin.cup_rad_s === 0) {
    if (spin.water_rad_s === 0) return 0.0;
    const tau = spinTimeS(cup.depth_m, spin.water_rad_s);
    return (spin.water_rad_s * t) / (1 + t / (2 * tau));
  }
  const tau = spinTimeS(cup.depth_m, spin.cup_rad_s);
  const lag = spin.water_rad_s - spin.cup_rad_s;
  return spin.cup_rad_s * t + lag * tau * (1 - Math.exp(-t / tau));
}

/** The rate that sets the layer: the cup's while it turns, the water's while the cup is still. */
export const frameRate = (spin: Spin, water: number) => (spin.cup_rad_s > 0 ? spin.cup_rad_s : water);

/** The layer's flow `ζ = z/δ` above the floor, as shares: outwards and along. */
export function spiral(zeta: number): [number, number] {
  const e = Math.exp(-zeta);
  return [-e * Math.sin(zeta), 1 - e * Math.cos(zeta)];
}

/** The water `z` above the floor and `r` from the axis, relative to the floor, m/s: outwards and along. */
export function layerFlow(lag: number, rate: number, r: number, z: number): [number, number] {
  if (rate === 0) return [0.0, 0.0];
  const [out, along] = spiral(z / layerM(rate));
  const v = lag * r;
  return [v * out, v * along];
}

/** `w = Δ·δ`, m/s: up out of the layer, or down into it. */
export const upflowMS = (lag: number, rate: number) => (rate === 0 ? 0.0 : lag * layerM(rate));

/** The secondary flow above the layer, outwards and upwards, m/s. */
export function coreFlow(depthM: number, lag: number, rate: number, r: number, z: number): [number, number] {
  const w = upflowMS(lag, rate);
  return [(w * r) / (2 * depthM), w * (1 - z / depthM)];
}

/** How a flake `r` from the axis moves over the floor, m/s, outwards and along. */
export function flakeVelocity(lag: number, rate: number, r: number): [number, number] {
  const [out, along] = layerFlow(lag, rate, r, FLAKE_LIFT_M);
  const speed = Math.sqrt(out * out + along * along);
  if (speed <= SLIP_M_S) return [0.0, 0.0];
  const keep = 1 - SLIP_M_S / speed;
  return [out * keep, along * keep];
}

/** The engine's `Tea`: the flakes and how far things have turned. */
export interface Tea {
  r_m: number[];
  theta: number[];
  t_s: number;
  cup_rad: number;
  water_rad: number;
}

/** Mulberry32 from `seed`, `count` draws in [0, 1). */
export function uniforms(seed: number, count: number): number[] {
  if (!(seed >= 0 && seed <= MASK)) throw new Error("a seed is a whole number from 0 to 2³² − 1");
  if (!(count >= 0 && count <= 2 * MOST_FLAKES)) throw new Error("too many draws for the flakes");
  let state = seed >>> 0;
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    out.push(((t ^ (t >>> 14)) >>> 0) / 4294967296);
  }
  return out;
}

/** The flakes scattered evenly over the floor, the cup and the water at rest. */
export function scatter(seed: number = SEED, count: number = FLAKES): Tea {
  if (!(count >= 1 && count <= MOST_FLAKES)) throw new Error(`the floor holds 1 to ${MOST_FLAKES} flakes`);
  const u = uniforms(seed, 2 * count);
  const reach = SCATTER * CUP_RADIUS_M;
  const r = Array.from({ length: count }, (_, k) => reach * Math.sqrt(u[2 * k]));
  const theta = Array.from({ length: count }, (_, k) => 2 * Math.PI * u[2 * k + 1]);
  return { r_m: r, theta, t_s: 0.0, cup_rad: 0.0, water_rad: 0.0 };
}

function flakeRates(cup: Cup, spin: Spin, t: number, r: number): [number, number] {
  const water = waterRate(cup, spin, t);
  const [out, along] = flakeVelocity(water - spin.cup_rad_s, frameRate(spin, water), r);
  return [out, spin.cup_rad_s + (r > 0 ? along / r : 0.0)];
}

function flakeStep(cup: Cup, spin: Spin, t: number, r: number, theta: number, h: number): [number, number] {
  const k1 = flakeRates(cup, spin, t, r);
  const k2 = flakeRates(cup, spin, t + h / 2, r + (h / 2) * k1[0]);
  const k3 = flakeRates(cup, spin, t + h / 2, r + (h / 2) * k2[0]);
  const k4 = flakeRates(cup, spin, t + h, r + h * k3[0]);
  const rNext = r + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
  const thetaNext = theta + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
  return [Math.min(Math.max(rNext, 0.0), CUP_RADIUS_M - FLAKE_HALF_M), thetaNext];
}

/** The flakes `dt` seconds on, in equal steps of at most `FRAME_S`. */
export function advance(cup: Cup, spin: Spin, tea: Tea, dt: number): Tea {
  if (dt < 0) throw new Error("time runs forwards");
  const n = Math.max(1, Math.ceil(dt / FRAME_S));
  const h = dt / n;
  const r = [...tea.r_m];
  const theta = [...tea.theta];
  let t = tea.t_s;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < r.length; k++) [r[k], theta[k]] = flakeStep(cup, spin, t, r[k], theta[k], h);
    t += h;
  }
  return {
    r_m: r,
    theta,
    t_s: t,
    cup_rad: tea.cup_rad + spin.cup_rad_s * (t - tea.t_s),
    water_rad: tea.water_rad + waterTurnedRad(cup, spin, t) - waterTurnedRad(cup, spin, tea.t_s),
  };
}

/** The page's buttons: stir, turn the cup, stop it. */
export const PRESSES = ["stir", "turn", "brake"] as const;
export type Press = (typeof PRESSES)[number];

/** A button pressed `tea.t_s` seconds after the last: the new spin, from the water as it turns now,
 *  and the clock since the press back to naught. */
export function press(cup: Cup, button: Press, spin: Spin, tea: Tea): [Spin, Tea] {
  const water = waterRate(cup, spin, tea.t_s);
  let after: Spin;
  if (button === "stir") after = stir(cup);
  else if (button === "turn") after = turn(cup, water);
  else if (button === "brake") after = brake(water);
  else throw new Error(`the buttons are ${PRESSES.join(", ")}`);
  return [after, { ...tea, t_s: 0.0 }];
}

/** The engine's `TeaFigures`. */
export interface TeaFigures {
  water_rpm: number;
  cup_rpm: number;
  layer_m: number;
  spin_s: number;
  upflow_m_s: number;
  inflow_m_s: number;
}

export function figures(cup: Cup, spin: Spin, t: number): TeaFigures {
  const water = waterRate(cup, spin, t);
  const rate = frameRate(spin, water);
  const lag = water - spin.cup_rad_s;
  const perRpm = 60 / (2 * Math.PI);
  return {
    water_rpm: water * perRpm,
    cup_rpm: spin.cup_rad_s * perRpm,
    layer_m: rate > 0 ? layerM(rate) : 0.0,
    spin_s: spinTimeS(cup.depth_m, rateRadS(cup.speed_rpm)),
    upflow_m_s: upflowMS(lag, rate),
    inflow_m_s: PEAK_INFLOW * lag * CUP_RADIUS_M,
  };
}
