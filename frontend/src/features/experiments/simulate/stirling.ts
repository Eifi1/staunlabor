/**
 * The Stirling engine, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/stirling.py` — Schmidt's isothermal
 * pressure over the crank, the work and heats of a turn, the ideal cycle
 * beside it, the plate temperatures it starts at, and the flywheel stepped by
 * Runge–Kutta — held to it by `simulate.test.ts`.
 *
 * Why here: the flywheel is stepped sixty times a second against the gas's
 * torque, and a plate slider must change the loop and the speed at once.
 * There is no route; a change to the physics is made in Python first.
 */

import { copysign, radians, roundHalfEven } from "./python";

export const ZERO_C = 273.15;
export const ROOM_C = 20.0;
export const ICE_C = 0.0;
export const HAND_C = 33.0;
export const HOT_WATER_C = 80.0;
export const ROOM_PA = 101_325.0;
export const CYCLE_STEPS = 360;
export const STEP_S = 1e-3;
export const REST_RAD = 2.0;
export const PUSH_RAD_S = 2 * Math.PI;
export const PLATE_MIN_C = -40.0;
export const PLATE_MAX_C = 150.0;
export const BISECTIONS = 50;
export const NO_LOOP = 1e-12;

/** The engine's `StirlingEngine`. */
export interface StirlingEngine {
  plate_c: number;
  room_c: number;
  chamber_m: number;
  displacer_stroke_m: number;
  clearance_m: number;
  bore_m: number;
  stroke_m: number;
  phase_deg: number;
  inertia_kg_m2: number;
  friction_n_m: number;
  damping_n_m_s: number;
}

export const kelvin = (celsius: number) => celsius + ZERO_C;

/** `[V_D, V_P]`: the displacer's and the piston's swept volumes. */
export function sweptM3(e: StirlingEngine): [number, number] {
  return [(Math.PI / 4) * e.chamber_m ** 2 * e.displacer_stroke_m, (Math.PI / 4) * e.bore_m ** 2 * e.stroke_m];
}

/** `V_d`: the air left on either side of the displacer. */
export function deadM3(e: StirlingEngine): number {
  return (Math.PI / 4) * e.chamber_m ** 2 * e.clearance_m;
}

/** `[V_u, V_o]` at the crank angle: below the displacer and above it with the cylinder. */
export function volumesM3(e: StirlingEngine, angleRad: number): [number, number] {
  const [displacer, piston] = sweptM3(e);
  const dead = deadM3(e);
  const phase = radians(e.phase_deg);
  const below = dead + (displacer / 2) * (1 - Math.cos(angleRad));
  const above = dead + (displacer / 2) * (1 + Math.cos(angleRad)) + (piston / 2) * (1 - Math.cos(angleRad - phase));
  return [below, above];
}

export function volumeM3(e: StirlingEngine, angleRad: number): number {
  const [below, above] = volumesM3(e, angleRad);
  return below + above;
}

function reduced(e: StirlingEngine, angleRad: number): number {
  const [below, above] = volumesM3(e, angleRad);
  return below / kelvin(e.plate_c) + above / kelvin(e.room_c);
}

/** `MR`: the air that makes the pressure's mean over a turn the room's. */
export function gasJK(e: StirlingEngine): number {
  const [displacer, piston] = sweptM3(e);
  const dead = deadM3(e);
  const phase = radians(e.phase_deg);
  const belowK = kelvin(e.plate_c);
  const aboveK = kelvin(e.room_c);
  const d0 = (dead + displacer / 2) / belowK + (dead + displacer / 2 + piston / 2) / aboveK;
  const d1 = -displacer / (2 * belowK) + displacer / (2 * aboveK) - (piston * Math.cos(phase)) / (2 * aboveK);
  const d2 = -(piston * Math.sin(phase)) / (2 * aboveK);
  return ROOM_PA * Math.sqrt(d0 * d0 - d1 * d1 - d2 * d2);
}

export function pressurePa(e: StirlingEngine, angleRad: number): number {
  return gasJK(e) / reduced(e, angleRad);
}

/** `τ_gas = (p − p₀)·dV/dθ`: positive turns the flywheel forwards. */
export function torqueNM(e: StirlingEngine, angleRad: number): number {
  const [, piston] = sweptM3(e);
  const lean = (piston / 2) * Math.sin(angleRad - radians(e.phase_deg));
  return (pressurePa(e, angleRad) - ROOM_PA) * lean;
}

/** The engine's `Cycle`. */
export interface Cycle {
  work_j: number;
  below_heat_j: number;
  above_heat_j: number;
  efficiency: number;
  carnot: number;
  ideal_work_j: number;
  gas_j_k: number;
  min_volume_m3: number;
  max_volume_m3: number;
  min_pressure_pa: number;
  max_pressure_pa: number;
}

export function cycle(e: StirlingEngine): Cycle {
  const n = CYCLE_STEPS;
  const h = (2 * Math.PI) / n;
  const [displacer, piston] = sweptM3(e);
  const phase = radians(e.phase_deg);
  let work = 0;
  let belowHeat = 0;
  let least = Infinity;
  let most = -Infinity;
  for (let k = 0; k < n; k++) {
    const angle = k * h;
    const p = pressurePa(e, angle);
    least = Math.min(least, p);
    most = Math.max(most, p);
    work += ((p * piston) / 2) * Math.sin(angle - phase);
    belowHeat += ((p * displacer) / 2) * Math.sin(angle);
  }
  work *= h;
  belowHeat *= h;
  const aboveHeat = work - belowHeat;
  const belowK = kelvin(e.plate_c);
  const aboveK = kelvin(e.room_c);
  let efficiency = 0;
  let carnot = 0;
  if (belowK > aboveK) {
    efficiency = work / belowHeat;
    carnot = 1 - aboveK / belowK;
  } else if (belowK < aboveK) {
    efficiency = work / aboveHeat;
    carnot = 1 - belowK / aboveK;
  }
  if (Math.abs(work) <= NO_LOOP * ROOM_PA * piston) efficiency = 0;
  const smallest = 2 * deadM3(e) + displacer;
  const gas = gasJK(e);
  return {
    work_j: work,
    below_heat_j: belowHeat,
    above_heat_j: aboveHeat,
    efficiency,
    carnot,
    ideal_work_j: gas * (belowK - aboveK) * Math.log((smallest + piston) / smallest),
    gas_j_k: gas,
    min_volume_m3: smallest,
    max_volume_m3: smallest + piston,
    min_pressure_pa: least,
    max_pressure_pa: most,
  };
}

export function workJ(e: StirlingEngine): number {
  return cycle(e).work_j;
}

/** The engine's `LoopPoint`. */
export interface LoopPoint {
  angle_rad: number;
  volume_m3: number;
  pressure_pa: number;
}

/** The p–V loop, `points` steps of the crank and back to the start. */
export function loop(e: StirlingEngine, points: number = CYCLE_STEPS): LoopPoint[] {
  const out: LoopPoint[] = [];
  for (let k = 0; k <= points; k++) {
    const angle = (2 * Math.PI * k) / points;
    out.push({ angle_rad: angle, volume_m3: volumeM3(e, angle), pressure_pa: pressurePa(e, angle) });
  }
  return out;
}

/** The ideal Stirling cycle between the engine's volumes, with its air, as `[V, p]`. */
export function idealLoop(e: StirlingEngine, points = 60): [number, number][] {
  const c = cycle(e);
  const gas = c.gas_j_k;
  const least = c.min_volume_m3;
  const most = c.max_volume_m3;
  const out: [number, number][] = [];
  for (const [kelvins, start, end] of [
    [kelvin(e.plate_c), least, most],
    [kelvin(e.room_c), most, least],
  ]) {
    for (let k = 0; k <= points; k++) {
      const v = start + ((end - start) * k) / points;
      out.push([v, (gas * kelvins) / v]);
    }
  }
  out.push(out[0]);
  return out;
}

/** `(W/2π − τ_R)/b`, the way the work points; nought where it cannot pay the dry friction. */
export function steadySpeedRadS(e: StirlingEngine): number {
  const w = workJ(e);
  const torque = Math.abs(w) / (2 * Math.PI) - e.friction_n_m;
  if (torque <= 0) return 0;
  return copysign(torque / e.damping_n_m_s, w);
}

/** `[below, above]`: the plate temperatures at which it just keeps running. */
export function startC(e: StirlingEngine): [number | null, number | null] {
  const runs = (plate: number) => Math.abs(workJ({ ...e, plate_c: plate })) > 2 * Math.PI * e.friction_n_m;
  const out: (number | null)[] = [];
  for (const end of [PLATE_MIN_C, PLATE_MAX_C]) {
    if (!runs(end)) {
      out.push(null);
      continue;
    }
    let idle = e.room_c;
    let running = end;
    for (let i = 0; i < BISECTIONS; i++) {
      const mid = (idle + running) / 2;
      if (runs(mid)) running = mid;
      else idle = mid;
    }
    out.push((idle + running) / 2);
  }
  return [out[0], out[1]];
}

/** The engine's `Flywheel`: the crank angle, counted on, and the speed, forwards positive. */
export interface Flywheel {
  angle_rad: number;
  speed_rad_s: number;
}

export const AT_REST: Flywheel = { angle_rad: REST_RAD, speed_rad_s: 0 };

/** Which way the dry friction acts over the next step: against the turn, or,
 *  from rest, against the gas's push if that beats it; nought if it holds. */
function sense(e: StirlingEngine, s: Flywheel): number {
  if (s.speed_rad_s > 0) return 1;
  if (s.speed_rad_s < 0) return -1;
  const gas = torqueNM(e, s.angle_rad);
  if (Math.abs(gas) <= e.friction_n_m) return 0;
  return gas > 0 ? 1 : -1;
}

function acceleration(e: StirlingEngine, angle: number, speed: number, way: number): number {
  return (torqueNM(e, angle) - way * e.friction_n_m - e.damping_n_m_s * speed) / e.inertia_kg_m2;
}

/** One Runge–Kutta step, the dry friction's direction held over it; a
 *  flywheel whose speed changes sign within it stops there. */
export function step(e: StirlingEngine, s: Flywheel, h: number = STEP_S): Flywheel {
  const way = sense(e, s);
  if (way === 0) return s;
  const a = s.angle_rad;
  const w = s.speed_rad_s;
  const k1 = acceleration(e, a, w, way);
  const a2 = a + (h / 2) * w;
  const w2 = w + (h / 2) * k1;
  const k2 = acceleration(e, a2, w2, way);
  const a3 = a + (h / 2) * w2;
  const w3 = w + (h / 2) * k2;
  const k3 = acceleration(e, a3, w3, way);
  const a4 = a + h * w3;
  const w4 = w + h * k3;
  const k4 = acceleration(e, a4, w4, way);
  const angle = a + (h / 6) * (w + 2 * w2 + 2 * w3 + w4);
  let speed = w + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
  if (way * speed < 0) speed = 0;
  return { angle_rad: angle, speed_rad_s: speed };
}

/** `round(duration/STEP_S)` steps on: Python's `round`, half to even. */
export function advance(e: StirlingEngine, s: Flywheel, durationS: number): Flywheel {
  const steps = roundHalfEven(durationS / STEP_S);
  let out = s;
  for (let k = 0; k < steps; k++) out = step(e, out);
  return out;
}

/** The engine's `FlywheelRun`. */
export interface FlywheelRun {
  t: number[];
  angle_rad: number[];
  speed_rad_s: number[];
}

export function run(e: StirlingEngine, start: Flywheel, durationS: number, samplesPerS = 50): FlywheelRun {
  const every = Math.max(1, roundHalfEven(1 / (samplesPerS * STEP_S)));
  const steps = roundHalfEven(durationS / STEP_S);
  const out: FlywheelRun = { t: [0], angle_rad: [start.angle_rad], speed_rad_s: [start.speed_rad_s] };
  let s = start;
  for (let k = 1; k <= steps; k++) {
    s = step(e, s);
    if (k % every === 0) {
      out.t.push(k * STEP_S);
      out.angle_rad.push(s.angle_rad);
      out.speed_rad_s.push(s.speed_rad_s);
    }
  }
  return out;
}

/** The engine's `Figures`. */
export interface Figures {
  work_j: number;
  power_w: number;
  steady_rad_s: number;
  steady_rpm: number;
  efficiency: number;
  carnot: number;
  ideal_work_j: number;
  start_below_c: number | null;
  start_above_c: number | null;
}

export function figures(e: StirlingEngine): Figures {
  const c = cycle(e);
  const speed = steadySpeedRadS(e);
  const [below, above] = startC(e);
  return {
    work_j: c.work_j,
    power_w: (Math.abs(c.work_j) * Math.abs(speed)) / (2 * Math.PI),
    steady_rad_s: speed,
    steady_rpm: (speed * 60) / (2 * Math.PI),
    efficiency: c.efficiency,
    carnot: c.carnot,
    ideal_work_j: c.ideal_work_j,
    start_below_c: below,
    start_above_c: above,
  };
}
