/**
 * The petrol engine, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/otto_cycle.py` — the air-standard Otto
 * cycle at every angle of the crank, the torque of one and of all cylinders, the
 * flywheel's store and the speed that follows it, and the page's figures — held
 * to it by `simulate.test.ts`.
 *
 * Why here: the crank turns 60 frames a second, by hand as well, and the
 * cylinder, the loop and the torque follow at once. Closed forms, no time loop.
 * A change to the model is made in Python first.
 */

export const AIR_BAR = 1.0;
export const AIR_K = 300.0;
export const ZERO_K = 273.15;
export const CV_KJ = 0.717;
export const GAMMA = 1.4;
export const HEAT_KJ_KG = 800.0;
export const BURNT_GAMMA = 1.3;
export const ROAD_SHARE = [0.2, 0.4] as const;
export const USUAL_RATIO = [8.0, 12.0] as const;
export const BORE_MM = 86.0;
export const STROKE_MM = 86.0;
export const ROD_MM = 145.0;
export const WHEEL_MM = 300.0;
export const SPEED_RPM = 1000.0;
export const STROKE_DEG = 180.0;
export const CYCLE_DEG = 720.0;
export const STEP_DEG = 1.0;
export const RATIO_LEAST = 4.0;
export const RATIO_MOST = 16.0;
export const CYLINDERS_MOST = 6;
export const WHEEL_LEAST_KG = 1.0;
export const WHEEL_MOST_KG = 40.0;

/** The engine's `Motor`: the squeezing, the cylinders firing in turn, the flywheel's mass. */
export interface Motor {
  ratio: number;
  cylinders: number;
  wheel_kg: number;
}

/** The engine's `EngineFigures`. */
export interface EngineFigures {
  efficiency: number;
  carnot: number;
  squeezed_k: number;
  hottest_k: number;
  spent_k: number;
  squeezed_bar: number;
  peak_bar: number;
  spent_bar: number;
  heat_j: number;
  work_j: number;
  lost_j: number;
  work_kj_kg: number;
  taken_j: number;
  pushed_j: number;
  mean_nm: number;
  most_nm: number;
  least_nm: number;
  interval_deg: number;
  swing_j: number;
  stored_j: number;
  emptiest_deg: number;
  slowest_rpm: number | null;
  fastest_rpm: number | null;
}

const within = (x: number, least: number, most: number) => Number.isFinite(x) && x >= least && x <= most;

function checkRatio(ratio: number): void {
  if (!within(ratio, RATIO_LEAST, RATIO_MOST)) {
    throw new Error(`the gas is squeezed ${RATIO_LEAST} to ${RATIO_MOST} times`);
  }
}

/** The engine's `Motor.__post_init__`: the same bounds, the same refusals. */
function checkMotor(m: Motor): void {
  checkRatio(m.ratio);
  if (!Number.isInteger(m.cylinders)) throw new Error("an engine has whole cylinders");
  if (!within(m.cylinders, 1, CYLINDERS_MOST)) throw new Error(`the engine has 1 to ${CYLINDERS_MOST} cylinders`);
  if (!within(m.wheel_kg, WHEEL_LEAST_KG, WHEEL_MOST_KG)) {
    throw new Error(`the flywheel weighs ${WHEEL_LEAST_KG} to ${WHEEL_MOST_KG} kg`);
  }
}

/** The angle in its round, 0 up to 720°, as Python's `%` has it. */
function turnOf(angleDeg: number): number {
  if (!Number.isFinite(angleDeg)) throw new Error("the crank stands at some angle");
  return ((angleDeg % CYCLE_DEG) + CYCLE_DEG) % CYCLE_DEG;
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const areaM2 = () => (Math.PI * (BORE_MM / 1000) ** 2) / 4;
const sweptL = () => areaM2() * STROKE_MM;

export function efficiency(ratio: number, gamma: number = GAMMA): number {
  checkRatio(ratio);
  if (!(Number.isFinite(gamma) && gamma > 1)) throw new Error("a gas's γ is above 1");
  return 1 - ratio ** (1 - gamma);
}

export function depthMm(angleDeg: number): number {
  const a = radians(turnOf(angleDeg));
  const crank = STROKE_MM / 2;
  return crank * (1 - Math.cos(a)) + ROD_MM - Math.sqrt(ROD_MM ** 2 - (crank * Math.sin(a)) ** 2);
}

export function advanceMm(angleDeg: number): number {
  const a = radians(turnOf(angleDeg));
  const crank = STROKE_MM / 2;
  const side = crank * Math.sin(a);
  return side + (side * crank * Math.cos(a)) / Math.sqrt(ROD_MM ** 2 - side ** 2);
}

export function volumeL(ratio: number, angleDeg: number): number {
  checkRatio(ratio);
  return sweptL() / (ratio - 1) + areaM2() * depthMm(angleDeg);
}

/** The gas's temperature squeezed, burning, and as the valve opens. */
function states(ratio: number): [number, number, number] {
  const squeezed = AIR_K * ratio ** (GAMMA - 1);
  const hottest = squeezed + HEAT_KJ_KG / CV_KJ;
  return [squeezed, hottest, hottest * ratio ** (1 - GAMMA)];
}

export function pressureBar(ratio: number, angleDeg: number): number {
  const turn = turnOf(angleDeg);
  const volume = volumeL(ratio, turn);
  if (turn < STROKE_DEG || turn >= 3 * STROKE_DEG) return AIR_BAR;
  const low = turn >= 2 * STROKE_DEG ? (AIR_BAR * states(ratio)[2]) / AIR_K : AIR_BAR;
  return low * (volumeL(ratio, STROKE_DEG) / volume) ** GAMMA;
}

export function temperatureK(ratio: number, angleDeg: number): number | null {
  const turn = turnOf(angleDeg);
  if (turn < STROKE_DEG || turn >= 3 * STROKE_DEG) return null;
  const held = pressureBar(ratio, turn) * volumeL(ratio, turn);
  return (AIR_K * held) / (AIR_BAR * volumeL(ratio, STROKE_DEG));
}

export function torqueNm(ratio: number, angleDeg: number): number {
  return (pressureBar(ratio, angleDeg) - AIR_BAR) * 100 * areaM2() * advanceMm(angleDeg);
}

export function givenJ(ratio: number, angleDeg: number): number {
  const turn = turnOf(angleDeg);
  if (turn < STROKE_DEG) return 0;
  const full = volumeL(ratio, STROKE_DEG);
  const least = volumeL(ratio, 0);
  /** From the least room to `volume`, on the curve that ends at `lowBar`; 1 bar·L is 100 J. */
  const release = (lowBar: number, volume: number) => {
    const start = lowBar * (full / least) ** GAMMA * least;
    const end = lowBar * (full / volume) ** GAMMA * volume;
    return 100 * ((start - end) / (GAMMA - 1) - AIR_BAR * (volume - least));
  };
  const taken = release(AIR_BAR, full);
  const spentBar = (AIR_BAR * states(ratio)[2]) / AIR_K;
  if (turn < 2 * STROKE_DEG) return release(AIR_BAR, volumeL(ratio, turn)) - taken;
  if (turn < 3 * STROKE_DEG) return release(spentBar, volumeL(ratio, turn)) - taken;
  return release(spentBar, full) - taken;
}

export function totalTorqueNm(m: Motor, angleDeg: number): number {
  const apart = CYCLE_DEG / m.cylinders;
  let sum = 0;
  for (let k = 0; k < m.cylinders; k++) sum += torqueNm(m.ratio, angleDeg + k * apart);
  return sum;
}

/** What the flywheel has gained since the round began, every `STEP_DEG`, the load taking the mean. */
function storesJ(m: Motor): number[] {
  const apart = CYCLE_DEG / m.cylinders;
  const work = givenJ(m.ratio, 3 * STROKE_DEG);
  return Array.from({ length: Math.round(CYCLE_DEG / STEP_DEG) }, (_, i) => {
    const angle = i * STEP_DEG;
    let given = 0;
    for (let k = 0; k < m.cylinders; k++) {
      const at = angle + k * apart;
      given += givenJ(m.ratio, at) + (at >= CYCLE_DEG ? work : 0);
    }
    return given - (m.cylinders * work * angle) / CYCLE_DEG;
  });
}

const inertia = (m: Motor) => (m.wheel_kg * (WHEEL_MM / 2000) ** 2) / 2;
const omega = () => (2 * Math.PI * SPEED_RPM) / 60;

export function speedsRpm(m: Motor): number[] {
  checkMotor(m);
  const store = storesJ(m);
  const low = Math.min(...store);
  const half = (Math.max(...store) - low) / (2 * inertia(m) * omega());
  if (half >= omega()) return [];
  const slowest = omega() - half;
  return store.map((e) => (Math.sqrt(slowest ** 2 + (2 * (e - low)) / inertia(m)) * 30) / Math.PI);
}

export function figures(m: Motor): EngineFigures {
  checkMotor(m);
  const share = efficiency(m.ratio);
  const [squeezed, hottest, spent] = states(m.ratio);
  const full = volumeL(m.ratio, STROKE_DEG);
  const airKg = (AIR_BAR * full * 0.1) / ((GAMMA - 1) * CV_KJ * AIR_K);
  const heat = 1000 * airKg * HEAT_KJ_KG;
  const work = share * heat;
  const taken = -givenJ(m.ratio, 2 * STROKE_DEG - 1e-9);
  const turning = Array.from({ length: Math.round(CYCLE_DEG / STEP_DEG) }, (_, i) => totalTorqueNm(m, i * STEP_DEG));
  const store = storesJ(m);
  const low = Math.min(...store);
  const speeds = speedsRpm(m);
  return {
    efficiency: share,
    carnot: 1 - AIR_K / hottest,
    squeezed_k: squeezed,
    hottest_k: hottest,
    spent_k: spent,
    squeezed_bar: (AIR_BAR * m.ratio * squeezed) / AIR_K,
    peak_bar: (AIR_BAR * m.ratio * hottest) / AIR_K,
    spent_bar: (AIR_BAR * spent) / AIR_K,
    heat_j: heat,
    work_j: work,
    lost_j: heat - work,
    work_kj_kg: share * HEAT_KJ_KG,
    taken_j: taken,
    pushed_j: work + taken,
    mean_nm: (m.cylinders * work) / (4 * Math.PI),
    most_nm: Math.max(...turning),
    least_nm: Math.min(...turning),
    interval_deg: CYCLE_DEG / m.cylinders,
    swing_j: Math.max(...store) - low,
    stored_j: (inertia(m) * omega() ** 2) / 2,
    emptiest_deg: store.findIndex((held) => held <= low + 1e-9 * (Math.max(...store) - low)) * STEP_DEG,
    slowest_rpm: speeds.length ? Math.min(...speeds) : null,
    fastest_rpm: speeds.length ? Math.max(...speeds) : null,
  };
}
