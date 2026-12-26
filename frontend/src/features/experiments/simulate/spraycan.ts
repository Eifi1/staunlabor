/**
 * A spray can growing cold, in the browser: a port of `backend/staunlabor/domain/experiments/spray_cooling.py` — the propellant's
 * liquid and vapour, the balance of mass and energy while the valve is open, and the figures — held to it by `simulate.test.ts`.
 *
 * Why here: the can empties while the reader watches and changes it. A change to the model is made in Python first.
 */

const ZERO_K = 273.15;
const AIR_BAR = 1.01325;

const CAN_L = 0.5;
const STEEL_G = 85;
const STEEL_J_GK = 0.49;
const AIR_W_K = 0.4;

export const END_S = 60;
const STEP_S = 0.05;
const STEPS_PER_SAMPLE = 10;

export const FILL_G = [30, 250] as const;
export const FLOW_G_S = [0.2, 1.5] as const;
export const ROOM_C = [5, 30] as const;
const FLOW_AT_C = 20;

export type GasName = "butane" | "isobutane" | "r134a";
export type Tap = "vapour" | "liquid";

type Row = readonly [number, number, number, number, number, number];

/** NIST's saturation tables, as the engine has them: °C; bar; the liquid's kg/m³ and kJ/kg; the vapour's. */
const TABLE: Record<GasName, readonly Row[]> = {
  butane: [
    [-30, 0.2821, 631.89, 132.52, 0.82463, 543.01],
    [-25, 0.35909, 626.84, 143.51, 1.0319, 549.98],
    [-20, 0.45213, 621.73, 154.6, 1.2782, 556.98],
    [-15, 0.56346, 616.57, 165.79, 1.5684, 564.02],
    [-10, 0.69552, 611.35, 177.08, 1.9078, 571.08],
    [-5, 0.85089, 606.08, 188.48, 2.302, 578.17],
    [0, 1.0323, 600.73, 200, 2.7567, 585.27],
    [5, 1.2425, 595.32, 211.64, 3.2783, 592.39],
    [10, 1.4845, 589.83, 223.4, 3.8734, 599.53],
    [15, 1.7615, 584.25, 235.28, 4.549, 606.66],
    [20, 2.0765, 578.59, 247.3, 5.3126, 613.8],
    [25, 2.4329, 572.83, 259.46, 6.1722, 620.94],
    [30, 2.8341, 566.98, 271.76, 7.1366, 628.06],
  ],
  isobutane: [
    [-30, 0.46622, 613.61, 133.68, 1.3729, 514.4],
    [-25, 0.58427, 608.27, 144.43, 1.6931, 520.99],
    [-20, 0.72477, 602.88, 155.3, 2.0687, 527.61],
    [-15, 0.89053, 597.41, 166.29, 2.506, 534.26],
    [-10, 1.0845, 591.88, 177.4, 3.0117, 540.93],
    [-5, 1.3098, 586.27, 188.63, 3.5928, 547.63],
    [0, 1.5696, 580.58, 200, 4.257, 554.34],
    [5, 1.8672, 574.8, 211.5, 5.0121, 561.06],
    [10, 2.2061, 568.92, 223.15, 5.867, 567.78],
    [15, 2.5899, 562.95, 234.94, 6.8308, 574.5],
    [20, 3.0222, 556.86, 246.88, 7.9134, 581.21],
    [25, 3.5067, 550.65, 258.98, 9.1258, 587.9],
    [30, 4.0472, 544.31, 271.24, 10.48, 594.57],
  ],
  r134a: [
    [-30, 0.84378, 1388.4, 160.79, 4.4259, 380.32],
    [-25, 1.064, 1373.4, 167.19, 5.5059, 383.45],
    [-20, 1.3273, 1358.3, 173.64, 6.7845, 386.55],
    [-15, 1.6394, 1342.8, 180.14, 8.287, 389.63],
    [-10, 2.006, 1327.1, 186.7, 10.041, 392.66],
    [-5, 2.4334, 1311.1, 193.32, 12.077, 395.66],
    [0, 2.928, 1294.8, 200, 14.428, 398.6],
    [5, 3.4966, 1278.1, 206.75, 17.131, 401.49],
    [10, 4.1461, 1261, 213.58, 20.226, 404.32],
    [15, 4.8837, 1243.4, 220.48, 23.758, 407.07],
    [20, 5.7171, 1225.3, 227.47, 27.78, 409.75],
    [25, 6.6538, 1206.7, 234.55, 32.35, 412.33],
    [30, 7.702, 1187.5, 241.72, 37.535, 414.82],
  ],
};

const GAMMA: Record<GasName, number> = { butane: 1.119, isobutane: 1.13, r134a: 1.179 };

/** The engine's `Can`: the propellant and its grams, what leaves, the valve's flow at 20 °C, g/s, and the room, °C. */
export interface Can {
  gas: GasName;
  tap: Tap;
  fill_g: number;
  flow_g_s: number;
  room_c: number;
}

/** The engine's `Sample`: the can so long after the valve opened. */
export interface Sample {
  s: number;
  t_c: number;
  bar: number;
  flow_g_s: number;
  sprayed_g: number;
  evaporated_g: number;
  heat_kj: number;
  liquid_l: number;
}

/** The engine's `SpraycanFigures`. */
export interface SpraycanFigures {
  latent_j_g: number;
  boiling_c: number;
  frost_s: number | null;
  dry_s: number | null;
}

interface State {
  bar: number;
  liquid_rho: number;
  liquid_h: number;
  vapour_rho: number;
  vapour_h: number;
}

const inside = (v: number, low: number, high: number) => v >= low && v <= high;

/** The engine's `Can.__post_init__`: the same bounds, the same refusals. */
function checkCan(can: Can): void {
  if (!Object.hasOwn(TABLE, can.gas)) throw new Error("the can holds butane, isobutane or r134a");
  if (can.tap !== "vapour" && can.tap !== "liquid") throw new Error("vapour or liquid leaves the can");
  if (!inside(can.fill_g, ...FILL_G)) throw new Error("the can holds 30 to 250 g");
  if (!inside(can.flow_g_s, ...FLOW_G_S)) throw new Error("the valve lets out 0.2 to 1.5 g/s");
  if (!inside(can.room_c, ...ROOM_C)) throw new Error("the room is at 5 to 30 °C");
}

/** How many of the rows stand at or below a value in one column, as Python's `bisect_right`. */
function rowsUpTo(rows: readonly Row[], column: 0 | 1, value: number): number {
  const above = rows.findIndex((row) => row[column] > value);
  return above < 0 ? rows.length : above;
}

function saturated(gas: GasName, t_c: number): State {
  const rows = TABLE[gas];
  const k = Math.min(Math.max(rowsUpTo(rows, 0, t_c), 1), rows.length - 1);
  const [a, b] = [rows[k - 1], rows[k]];
  const share = (t_c - a[0]) / (b[0] - a[0]);
  // Straight over 1/T: the same share, stretched by the ratio of the absolute temperatures.
  const over = (share * (b[0] + ZERO_K)) / (t_c + ZERO_K);
  const curved = (i: number) => a[i] * Math.exp(over * Math.log(b[i] / a[i]));
  const straight = (i: number) => a[i] + share * (b[i] - a[i]);
  return {
    bar: curved(1),
    liquid_rho: straight(2),
    liquid_h: straight(3),
    vapour_rho: curved(4),
    vapour_h: straight(5),
  };
}

function boilingC(gas: GasName): number {
  const rows = TABLE[gas];
  const k = rowsUpTo(rows, 1, AIR_BAR);
  const [a, b] = [rows[k - 1], rows[k]];
  const share = Math.log(AIR_BAR / a[1]) / Math.log(b[1] / a[1]);
  const [cold, warm] = [1 / (a[0] + ZERO_K), 1 / (b[0] + ZERO_K)];
  return 1 / (cold + share * (warm - cold)) - ZERO_K;
}

/** The grams of liquid and of vapour that together fill the can. */
function split(s: State, massG: number): readonly [number, number] {
  const vapour = (s.vapour_rho * (s.liquid_rho * CAN_L - massG)) / (s.liquid_rho - s.vapour_rho);
  return [massG - vapour, vapour];
}

function energyJ(gas: GasName, massG: number, t_c: number): number {
  const s = saturated(gas, t_c);
  const [liquid, vapour] = split(s, massG);
  // u = h - p/ρ; a bar and a litre are 100 J.
  return liquid * s.liquid_h + vapour * s.vapour_h - 100 * s.bar * CAN_L + STEEL_G * STEEL_J_GK * t_c;
}

/** The temperature at which so much is left with so much energy, by the secant from the last one. */
function settle(gas: GasName, massG: number, energy: number, t_c: number): number {
  let [a, b] = [t_c, t_c - 0.05];
  let [fa, fb] = [energyJ(gas, massG, a) - energy, energyJ(gas, massG, b) - energy];
  for (let k = 0; k < 3 && fa !== fb; k++) {
    [a, b, fa] = [b, b - (fb * (b - a)) / (fb - fa), fb];
    fb = energyJ(gas, massG, b) - energy;
  }
  return b;
}

/** What the pressure makes of the flow, up to the valve's size. */
function drive(can: Can, s: State): number {
  if (s.bar <= AIR_BAR) return 0;
  if (can.tap === "liquid") return Math.sqrt(s.liquid_rho * (s.bar - AIR_BAR));
  const g = GAMMA[can.gas];
  const q = Math.max(AIR_BAR / s.bar, (2 / (g + 1)) ** (g / (g - 1)));
  return Math.sqrt(((2 * g) / (g - 1)) * s.bar * s.vapour_rho * (q ** (2 / g) - q ** ((g + 1) / g)));
}

/** The engine's `run`: the can with its valve held open, every half second, until the end or until the liquid is gone. */
export function run(can: Can, endS: number = END_S): Sample[] {
  checkCan(can);
  if (!inside(endS, 0, END_S)) throw new Error("the clock runs from 0 to 60 s");
  let [t, mass] = [can.room_c, can.fill_g];
  let energy = energyJ(can.gas, mass, t);
  const valve = can.flow_g_s / drive(can, saturated(can.gas, FLOW_AT_C));
  let [evaporated, heat] = [0, 0];
  const samples: Sample[] = [];
  const steps = Math.round(endS / STEP_S);
  for (let k = 0; k <= steps; k++) {
    const now = saturated(can.gas, t);
    const flow = valve * drive(can, now);
    const [liquid] = split(now, mass);
    if (k % STEPS_PER_SAMPLE === 0) {
      samples.push({
        s: k * STEP_S,
        t_c: t,
        bar: now.bar,
        flow_g_s: flow,
        sprayed_g: can.fill_g - mass,
        evaporated_g: evaporated,
        heat_kj: heat / 1000,
        liquid_l: liquid / now.liquid_rho,
      });
    }
    const out = flow * STEP_S;
    const byVapour = can.tap === "vapour";
    energy += AIR_W_K * (can.room_c - t) * STEP_S - out * (byVapour ? now.vapour_h : now.liquid_h);
    t = settle(can.gas, mass - out, energy, t);
    mass -= out;
    const [left] = split(saturated(can.gas, t), mass);
    if (left <= 0) break;
    const gone = liquid - left - (byVapour ? 0 : out);
    evaporated += gone;
    heat += gone * (now.vapour_h - now.liquid_h);
  }
  return samples;
}

/** The engine's `moment`: the last sample by then, or the last there is once the liquid is gone. */
export function moment(samples: readonly Sample[], s: number): Sample {
  if (!inside(s, 0, END_S)) throw new Error("the clock runs from 0 to 60 s");
  return samples[Math.min(Math.floor(s / (STEP_S * STEPS_PER_SAMPLE) + 1e-9), samples.length - 1)];
}

/** The engine's `figures`: the page's numbers for one can and its run. */
export function figures(can: Can, samples: readonly Sample[]): SpraycanFigures {
  const room = saturated(can.gas, can.room_c);
  const last = samples[samples.length - 1].s;
  return {
    latent_j_g: room.vapour_h - room.liquid_h,
    boiling_c: boilingC(can.gas),
    frost_s: samples.find((x) => x.t_c <= 0)?.s ?? null,
    dry_s: last >= END_S - 1e-9 ? null : last,
  };
}

/** The engine's `rewarm_min`: how long the shut can takes to lose half of what it is colder than the room, min. */
export function rewarmMin(can: Can, now: Sample): number | null {
  const lack = can.room_c - now.t_c;
  if (lack <= 0) return null;
  const mass = can.fill_g - now.sprayed_g;
  const halfJ = energyJ(can.gas, mass, now.t_c + lack / 2) - energyJ(can.gas, mass, now.t_c);
  return (Math.log(2) * halfJ) / (lack / 2) / AIR_W_K / 60;
}
