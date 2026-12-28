/**
 * The hair-raising ball, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/van_de_graaff.py` — what the belt
 * brings, the ball's capacitance, the leak's and the air's limits, the climb and its sparks, the voltage at which a hair stands — held to
 * it by `simulate.test.ts`. The sources and what is left out stand in the engine. A change to the model is made in Python first.
 */

const EPSILON_0 = 8.8541878188e-12;
const GRAVITY = 9.80665;
const AIR_V_M = 3e6;
const WIDTH_M = 0.05;
const HAIR_M = 70e-6;
const HAIR_KG_M3 = 1320.0;
const SPOON_M = 0.01;

/** The engine's `Machine`: radius, cm; belt speed, m/s, and charge, µC/m²; leak, GΩ; hairs on a square centimetre; their length, cm. */
export interface Machine {
  radius_cm: number;
  speed_m_s: number;
  charge_uc: number;
  leak_gohm: number;
  hairs_cm2: number;
  hair_cm: number;
}

/** The engine's `MachineFigures`. */
export interface MachineFigures {
  capacity_pf: number;
  current_ua: number;
  leak_kv: number;
  spark_kv: number;
  full_kv: number;
  tau_s: number;
  spark_s: number | null;
  spoon_kv: number;
  hair_kv: number;
  ball_uc: number;
  energy_j: number;
  power_w: number;
  drag_n: number;
  lift: number;
  coat_g: number;
}

const BOUNDS: [keyof Machine, number, number][] = [
  ["radius_cm", 10, 50],
  ["speed_m_s", 1, 10],
  ["charge_uc", 5, 26.6],
  ["leak_gohm", 1, 300],
  ["hairs_cm2", 1, 200],
  ["hair_cm", 5, 50],
];

/** The engine's `Machine.__post_init__`: the same bounds, the same refusals. */
function checkMachine(m: Machine): void {
  for (const [name, low, high] of BOUNDS) {
    if (!(m[name] >= low && m[name] <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

function checkVoltage(kv: number): void {
  if (!(Number.isFinite(kv) && kv >= 0)) throw new Error("the ball's voltage is naught or more");
}

const capacityF = (m: Machine) => (4 * Math.PI * EPSILON_0 * m.radius_cm) / 100;
const currentUa = (m: Machine) => m.charge_uc * WIDTH_M * m.speed_m_s;
const leakKv = (m: Machine) => m.leak_gohm * currentUa(m);
const sparkKv = (m: Machine) => (AIR_V_M * m.radius_cm) / 100 / 1000;
const tauS = (m: Machine) => m.leak_gohm * 1e9 * capacityF(m);

function hairKv(m: Machine): number {
  const weight = ((((HAIR_KG_M3 * Math.PI * HAIR_M ** 2) / 4) * m.hair_cm) / 100) * GRAVITY;
  return ((m.radius_cm / 100) * Math.sqrt((2 * m.hairs_cm2 * 1e4 * weight) / EPSILON_0)) / 1000;
}

export function timeToS(m: Machine, kv: number): number | null {
  checkVoltage(kv);
  const end = leakKv(m);
  return kv < end ? -tauS(m) * Math.log(1 - kv / end) : null;
}

/** The voltage `dtS` after `kv`, and how many sparks fell in between. */
export function advance(m: Machine, kv: number, dtS: number): [number, number] {
  checkMachine(m);
  checkVoltage(kv);
  if (!(Number.isFinite(dtS) && dtS >= 0)) throw new Error("the time is naught or more");
  const [end, top, tau] = [leakKv(m), sparkKv(m), tauS(m)];
  let [left, sparks, now] = [dtS, 0, kv];
  if (now >= top) [now, sparks] = [0, 1];
  const period = timeToS(m, top);
  if (period !== null) {
    const first = period - (timeToS(m, now) ?? 0);
    if (left >= first) {
      const more = Math.floor((left - first) / period);
      sparks += 1 + more;
      left -= first + more * period;
      now = 0;
    }
  }
  return [end + (now - end) * Math.exp(-left / tau), sparks];
}

export function figures(m: Machine, kv: number): MachineFigures {
  checkMachine(m);
  checkVoltage(kv);
  const [farad, current, volts] = [capacityF(m), currentUa(m), kv * 1000];
  const [leak, spark, hair] = [leakKv(m), sparkKv(m), hairKv(m)];
  return {
    capacity_pf: farad * 1e12,
    current_ua: current,
    leak_kv: leak,
    spark_kv: spark,
    full_kv: Math.min(leak, spark),
    tau_s: tauS(m),
    spark_s: timeToS(m, spark),
    spoon_kv: (m.charge_uc * 1e-6 * WIDTH_M * SPOON_M) / farad / 1000,
    hair_kv: hair,
    ball_uc: farad * volts * 1e6,
    energy_j: (farad * volts ** 2) / 2,
    power_w: current * 1e-6 * volts,
    drag_n: (current * 1e-6 * volts) / m.speed_m_s,
    lift: (kv / hair) ** 2,
    coat_g: ((2 * Math.PI * EPSILON_0 * volts ** 2) / GRAVITY) * 1000,
  };
}
