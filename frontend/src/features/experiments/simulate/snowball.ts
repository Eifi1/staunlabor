/**
 * The Earth as a snowball, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ice_albedo.py` — the balance of sunlight and heat at each latitude, the place where the
 * ice's edge comes to rest, and its way there — held to it by `simulate.test.ts`.
 *
 * Why here: the reader dims the Sun and watches the ice run, frame by frame. A change to the model is made in Python first.
 */

const SUN_W_M2 = 343;
const OUT_W_M2 = 202;
const OUT_PER_C = 1.9;
const CARRIED_PER_C = 3.04;
const OPEN = 0.32;
const ICE = 0.62;
const SPREAD = [1.241, 0.723] as const;
export const EDGE_C = -10;
const PACE = 1e-5;
const STEP_Y = 100;
const NEAR = 5e-4;
type Range = readonly [number, number];
export const SUN_PCT: Range = [85, 135];
export const GAS_W_M2: Range = [-15, 70];

const CARRY = CARRIED_PER_C / OUT_PER_C;
const EDGE = (OPEN + ICE) / 2;

/** The engine's `World`: the Sun in percent of today's, and the heat a stronger greenhouse holds back beyond today's. */
export interface World {
  sun_pct: number;
  gas_w_m2: number;
}

/** The engine's `SnowballFigures`: the page's numbers for an ice edge at `line`, the sine of its latitude. */
export interface SnowballFigures {
  latitude_deg: number;
  ice: number;
  thrown_back: number;
  mean_c: number;
  equator_c: number;
  pole_c: number;
  rest_line: number;
  tip_deg: number;
  freeze_pct: number;
  thaw_pct: number;
  bare_pct: number;
  freeze_gas_w_m2: number;
  thaw_gas_w_m2: number;
}

/** The engine's `World.__post_init__`: the same bounds, the same refusals. */
function checkWorld(world: World): void {
  if (!(world.sun_pct >= SUN_PCT[0] && world.sun_pct <= SUN_PCT[1])) {
    throw new Error("the Sun is at 85 to 135 percent of today's");
  }
  if (!(world.gas_w_m2 >= GAS_W_M2[0] && world.gas_w_m2 <= GAS_W_M2[1])) {
    throw new Error("the greenhouse holds back -15 to 70 W/m² beyond today's");
  }
}

function checkLine(line: number): void {
  if (!(line >= 0 && line <= 1)) throw new Error("the ice's edge lies between the equator (0) and the pole (1)");
}

/** The Earth's albedo: open on the equator's side of the edge, ice beyond, weighted by the sunlight. */
function thrownBack(line: number): number {
  return ICE - (ICE - OPEN) * (SPREAD[0] * line - (SPREAD[1] / 3) * line ** 3);
}

/** The sunlight that counts for the temperature at `at`, as a share of `Q`. */
function taken(line: number, at: number, albedo: number): number {
  const own = (SPREAD[0] - SPREAD[1] * at ** 2) * (1 - albedo);
  return (own + CARRY * (1 - thrownBack(line))) / (1 + CARRY);
}

function temperature(world: World, line: number, at: number, albedo: number): number {
  const sun = (SUN_W_M2 * world.sun_pct) / 100;
  return (sun * taken(line, at, albedo) - OUT_W_M2 + world.gas_w_m2) / OUT_PER_C;
}

/** The mean of the two, but bare ground at the pole with no ice left, and ice at the equator with nothing else left. */
function albedoAtEdge(line: number): number {
  if (line >= 1) return OPEN;
  return line <= 0 ? ICE : EDGE;
}

/** The yearly mean just at an ice edge at `line`. */
export function edgeC(world: World, line: number): number {
  checkLine(line);
  return temperature(world, line, line, EDGE);
}

/** Where the edge is warmest for any Sun. */
function tipLine(): number {
  const lost = CARRY * (ICE - OPEN);
  const a = lost * SPREAD[1];
  const b = 2 * SPREAD[1] * (1 - EDGE);
  return (Math.sqrt(b * b + 4 * a * lost * SPREAD[0]) - b) / (2 * a);
}

/** What the sunlight taken in must balance at the edge, in W/m². */
const needed = (gas: number) => OUT_W_M2 - gas + OUT_PER_C * EDGE_C;

/** The Sun, in percent of today's, at which an edge at `line` neither grows nor melts. */
export function balancePct(gas: number, line: number): number {
  checkLine(line);
  return (100 * needed(gas)) / (SUN_W_M2 * taken(line, line, EDGE));
}

/** The edge that holds itself, between the tipping latitude and the pole, if there is one. */
function smallCap(world: World): number | null {
  let [low, high] = [tipLine(), 1];
  if (edgeC(world, low) <= EDGE_C || edgeC(world, high) >= EDGE_C) return null;
  for (let k = 0; k < 60; k += 1) {
    const middle = (low + high) / 2;
    if (edgeC(world, middle) > EDGE_C) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** Where an edge at `line` comes to rest: at the small cap, at the pole or at the equator. */
function rest(world: World, line: number): number {
  checkLine(line);
  const off = temperature(world, line, line, albedoAtEdge(line)) - EDGE_C;
  if (off === 0) return line;
  const cap = smallCap(world);
  if (off > 0) return cap !== null && line <= cap ? cap : 1;
  return cap !== null && line >= cap ? cap : 0;
}

/** The edge `years` later: classical Runge–Kutta in steps of 100 years at most, held between the equator and the pole. */
export function advance(world: World, from: number, years: number): number {
  checkWorld(world);
  if (!(years >= 0 && years <= 1e6)) throw new Error("the edge is followed for up to a million years");
  const end = rest(world, from);
  const steps = Math.ceil(years / STEP_Y);
  const h = steps ? years / steps : 0;
  const within = (line: number) => Math.min(1, Math.max(0, line));
  const speed = (at: number) => PACE * (edgeC(world, within(at)) - EDGE_C);
  let line = from;
  for (let k = 0; k < steps; k += 1) {
    if (Math.abs(line - end) < NEAR) return end;
    const k1 = speed(line);
    const k2 = speed(line + (h / 2) * k1);
    const k3 = speed(line + (h / 2) * k2);
    const k4 = speed(line + h * k3);
    line = within(line + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4));
  }
  return Math.abs(line - end) < NEAR ? end : line;
}

/** What the page shows of a world whose ice reaches down to `line`. */
export function figures(world: World, line: number): SnowballFigures {
  checkWorld(world);
  checkLine(line);
  const thrown = thrownBack(line);
  const sun = (SUN_W_M2 * world.sun_pct) / 100;
  const need = needed(world.gas_w_m2);
  const tip = tipLine();
  const [most, least] = [taken(tip, tip, EDGE), taken(0, 0, ICE)];
  const degrees = (sine: number) => (Math.asin(sine) * 180) / Math.PI;
  return {
    latitude_deg: degrees(line),
    ice: 1 - line,
    thrown_back: thrown,
    mean_c: (sun * (1 - thrown) - OUT_W_M2 + world.gas_w_m2) / OUT_PER_C,
    equator_c: temperature(world, line, 0, line === 0 ? ICE : OPEN),
    pole_c: temperature(world, line, 1, line === 1 ? OPEN : ICE),
    rest_line: rest(world, line),
    tip_deg: degrees(tip),
    freeze_pct: (100 * need) / (SUN_W_M2 * most),
    thaw_pct: (100 * need) / (SUN_W_M2 * least),
    bare_pct: (100 * need) / (SUN_W_M2 * taken(1, 1, OPEN)),
    freeze_gas_w_m2: needed(0) - sun * most,
    thaw_gas_w_m2: needed(0) - sun * least,
  };
}
