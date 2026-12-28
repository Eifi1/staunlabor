/**
 * A swing door and a revolving door in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/revolving_door.py`: the cold
 * air each lets in while people go through, the heat that takes, and both doors moment by moment; held to it by `simulate.test.ts`.
 *
 * Why here: the doors move at 60 frames a second and the figures follow the sliders at once. A change to the model is made in Python first.
 */

const G_M_S2 = 9.81;
const KELVIN = 273.15;
export const INSIDE_C = 20;
const ORIFICE = 0.6;
const AIR_PA = 101325;
const AIR_J_KG_K = 287.05;
const AIR_CP = 1003.5;

const LEAF_M = 0.9;
export const DOOR_M = 2;
export const SWING_S = 3.7;
const VENT_M2 = 0.5;
const DRUM_M = 2.1;
export const BAYS = 4;

const STEPS = 20;
const HALVINGS = 60;

export const HEIGHTS_M = [0.2, 0.6, 1, 1.4, 1.8] as const;

export const OUTSIDE_C: readonly [number, number] = [-20, 15];
export const PEOPLE_MIN: readonly [number, number] = [1, 20];
export const HOLD_S: readonly [number, number] = [0, 30];
export const SHAFT_M: readonly [number, number] = [3, 60];
export const RPM: readonly [number, number] = [2, 10];

/** Schutrum and others 1961 at 5 turns a minute, read off a chart: difference of temperature (K), air carried across (L/s). */
export const MEASURED: readonly (readonly [number, number])[] = [
  [0, 70],
  [0.56, 109],
  [2.78, 164],
  [5.56, 204],
  [8.33, 235],
  [11.1, 259],
  [16.7, 282],
  [22.2, 306],
  [33.3, 337],
  [44.4, 361],
  [55.6, 376],
];
const MEASURED_RPM = 5;

/** The engine's `Setup`. */
export interface Setup {
  outside_c: number;
  people_min: number;
  hold_s: number;
  shaft_m: number;
  rpm: number;
}

/** The engine's `DoorFigures`. */
export interface DoorFigures {
  neutral_m: number;
  open_m3_s: number;
  share: number;
  swing_m3: number;
  revolving_m3: number;
  swing_m3_min: number;
  revolving_m3_min: number;
  swing_kw: number;
  revolving_kw: number;
  capacity_min: number;
}

/** The engine's `Film`. */
export interface Film {
  gap: number;
  neutral_m: number;
  speeds_m_s: number[];
  swing_m3: number;
  revolving_m3: number;
  turned: number;
  warmth: number[];
}

function check({ outside_c, people_min, hold_s, shaft_m, rpm }: Setup): void {
  const ranges: [string, number, readonly [number, number]][] = [
    ["outside_c", outside_c, OUTSIDE_C],
    ["people_min", people_min, PEOPLE_MIN],
    ["hold_s", hold_s, HOLD_S],
    ["rpm", rpm, RPM],
  ];
  for (const [name, value, [low, high]] of ranges) {
    if (!(low <= value && value <= high)) throw new Error(`${name} must be between ${low} and ${high}`);
  }
  if (shaft_m !== 0 && !(SHAFT_M[0] <= shaft_m && shaft_m <= SHAFT_M[1])) {
    throw new Error(`shaft_m must be 0 or between ${SHAFT_M[0]} and ${SHAFT_M[1]}`);
  }
}

const buoyancy = (outsideC: number) => (G_M_S2 * (INSIDE_C - outsideC)) / (KELVIN + (INSIDE_C + outsideC) / 2);

/** The cold air in and the warm air out (m³/s) through a doorway with the neutral level at `level`. */
function through(level: number, width: number, pull: number): [number, number] {
  const k = (ORIFICE * width * Math.sqrt(2 * pull) * 2) / 3;
  const below = level ** 1.5 - Math.max(0, level - DOOR_M) ** 1.5;
  return [k * below, k * Math.max(0, DOOR_M - level) ** 1.5];
}

/** The neutral level (m) at which as much air comes in as leaves through door and stairwell. */
function neutralM(width: number, shaft: number, pull: number): number {
  if (shaft === 0) return DOOR_M / 2;
  let [low, high] = [DOOR_M / 2, shaft];
  for (let i = 0; i < HALVINGS; i += 1) {
    const level = (low + high) / 2;
    const [cold, warm] = through(level, width, pull);
    if (cold < warm + ORIFICE * VENT_M2 * Math.sqrt(2 * pull * (shaft - level))) low = level;
    else high = level;
  }
  return (low + high) / 2;
}

const inflow = (width: number, shaft: number, pull: number) => through(neutralM(width, shaft, pull), width, pull)[0];

/** The cold air (m³) let in while the leaf opens, up to `until`: Simpson's rule. */
function openingM3(until: number, shaft: number, pull: number): number {
  const h = until / STEPS;
  let total = 0;
  for (let i = 0; i <= STEPS; i += 1) {
    const gap = LEAF_M * Math.sin(((Math.PI / 2) * i * h) / SWING_S);
    const weight = i === 0 || i === STEPS ? 1 : i % 2 ? 4 : 2;
    total += weight * inflow(gap, shaft, pull);
  }
  return (total * h) / 3;
}

/** The cold air (m³) the swing door has let in `seconds` after it began to open for one person. */
function swingM3({ outside_c, hold_s, shaft_m }: Setup, seconds: number): number {
  const pull = buoyancy(outside_c);
  const opening = openingM3(Math.min(seconds, SWING_S), shaft_m, pull);
  if (seconds <= SWING_S) return opening;
  const held = inflow(LEAF_M, shaft_m, pull) * Math.min(seconds - SWING_S, hold_s);
  const left = Math.min(SWING_S, Math.max(0, 2 * SWING_S + hold_s - seconds));
  return opening + held + (opening - openingM3(left, shaft_m, pull));
}

/** How often a bay's air could flow through its mouth, at the first rate, while it stands towards one side. */
function exchangesOf(pull: number, rpm: number): number {
  const mouth = (DRUM_M / 2) * ((2 * Math.PI) / BAYS);
  const bay = (((Math.PI * DRUM_M ** 2) / 4) * DOOR_M) / BAYS;
  const open = 60 / rpm / BAYS;
  return ((ORIFICE / 3) * mouth * DOOR_M * Math.sqrt(pull * DOOR_M) * open) / bay;
}

/** The share of a bay's air that is carried across. */
function shareOf(exchanges: number): number {
  const part = 1 - Math.exp(-exchanges);
  return part / (2 - part);
}

/** The air (m³/s) a revolving door that never stops carries across. */
const carriedM3S = (pull: number, rpm: number) =>
  ((((Math.PI * DRUM_M ** 2) / 4) * DOOR_M * rpm) / 60) * shareOf(exchangesOf(pull, rpm));

/** How warm a bay's air is (0 to 1) `turn` of a turn after its mouth began to open to the outside. */
function warmthOf(exchanges: number, turn: number): number {
  const outside = turn < 0.5;
  const along = outside ? 2 * turn : 2 * turn - 1;
  const passed = along < 0.5 ? 2 * along ** 2 : 1 - 2 * (1 - along) ** 2;
  const warmest = 1 / (2 - (1 - Math.exp(-exchanges)));
  const left = warmest * Math.exp(-exchanges * passed);
  return outside ? left : 1 - left;
}

/** The model's air (L/s) at each of `MEASURED`'s differences of temperature. */
export const measuredModelLs = (): number[] =>
  MEASURED.map(([dt]) => 1000 * carriedM3S(buoyancy(INSIDE_C - dt), MEASURED_RPM));

/** Both doors' air and heat for `setup`. */
export function figures(setup: Setup): DoorFigures {
  check(setup);
  const { outside_c, people_min, hold_s, shaft_m, rpm } = setup;
  const pull = buoyancy(outside_c);
  const open = inflow(LEAF_M, shaft_m, pull);
  const swing = swingM3(setup, 2 * SWING_S + hold_s);
  const turning = carriedM3S(pull, rpm);
  const halfTurn = (turning * 30) / rpm;
  const swingMin = Math.min(people_min * swing, 60 * open);
  const revolvingMin = Math.min(people_min * halfTurn, 60 * turning);
  const kwPerM3Min = ((AIR_PA / (AIR_J_KG_K * (KELVIN + outside_c))) * AIR_CP * (INSIDE_C - outside_c)) / 60_000;
  return {
    neutral_m: neutralM(LEAF_M, shaft_m, pull),
    open_m3_s: open,
    share: shareOf(exchangesOf(pull, rpm)),
    swing_m3: swing,
    revolving_m3: halfTurn,
    swing_m3_min: swingMin,
    revolving_m3_min: revolvingMin,
    swing_kw: swingMin * kwPerM3Min,
    revolving_kw: revolvingMin * kwPerM3Min,
    capacity_min: BAYS * rpm,
  };
}

/** Both doors `seconds` after one person set off through each. */
export function film(setup: Setup, seconds: number): Film {
  check(setup);
  if (seconds < 0) throw new Error("seconds must not be negative");
  const { outside_c, hold_s, shaft_m, rpm } = setup;
  const pull = buoyancy(outside_c);
  const left = 2 * SWING_S + hold_s - seconds;
  const gap = Math.sin((Math.PI / 2) * Math.max(0, Math.min(1, seconds / SWING_S, left / SWING_S)));
  const turned = Math.min(0.5, (seconds * rpm) / 60);
  const exchanges = exchangesOf(pull, rpm);
  const level = neutralM(LEAF_M * gap, shaft_m, pull);
  return {
    gap,
    neutral_m: level,
    speeds_m_s: HEIGHTS_M.map((y) => Math.sign(level - y) * Math.sqrt(2 * pull * Math.abs(level - y))),
    swing_m3: swingM3(setup, seconds),
    revolving_m3: (carriedM3S(pull, rpm) * turned * 60) / rpm,
    turned,
    warmth: Array.from({ length: BAYS }, (_, i) => warmthOf(exchanges, (0.25 + turned + i / BAYS) % 1)),
  };
}
