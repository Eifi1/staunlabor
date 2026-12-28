/**
 * The string of lights with a gap, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/series_parallel.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the reader lets lamps burn out and moves the sliders, and all three strings follow at once. No time loop.
 * Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const CURRENT_POWER = 0.6;
const LIGHT_POWER = 3.4;
const LIFE_POWER = -16.0;
export const RULE_UP_TO = 1.2;
const HALVINGS = 60;

type Ends = readonly [number, number];
const SUPPLY_V: Ends = [12.0, 230.0];
const LAMPS: Ends = [4, 50];
const LAMP_W: Ends = [0.2, 7.0];
const BRIDGE: Ends = [0.0, 1.0];
const FAILED = 10;

/** The engine's `Setup`: the supply, V, the lamps, how many burnt out, each one's power, W, a bridge's resistance as a share of a lamp's. */
export interface Setup {
  supply_v: number;
  lamps: number;
  failed: number;
  lamp_w: number;
  bridge: number;
}

/** The engine's `Figures`. */
export interface LightstringFigures {
  lamp_v: number;
  left_v: number;
  ratio: number;
  rough: boolean;
  light: number;
  life: number;
  string_light: number;
  whole_a: number;
  bridged_a: number;
  parallel_a: number;
}

/** The most lamps that may be burnt out in a string of so many. */
export const mostFailed = (lamps: number) => Math.min(FAILED, Math.floor(lamps / 2));

/** What the engine's `Setup` refuses. */
function check(s: Setup): void {
  const rows: [string, number, Ends][] = [
    ["the supply, V,", s.supply_v, SUPPLY_V],
    ["the lamps", s.lamps, LAMPS],
    ["each lamp's power, W,", s.lamp_w, LAMP_W],
    ["the bridge", s.bridge, BRIDGE],
  ];
  for (const [name, value, [least, most]] of rows)
    if (!(value >= least && value <= most)) throw new Error(`${name} is ${least} to ${most}`);
  if (s.lamps % 1 !== 0 || s.failed % 1 !== 0) throw new Error("lamps are whole numbers");
  if (!(s.failed >= 0 && s.failed <= mostFailed(s.lamps)))
    throw new Error(`burnt out are at most ${FAILED}, and no more than half`);
}

/** A lamp's light at `ratio` times its own voltage, against its light at its own. */
export const lightAt = (ratio: number) => ratio ** LIGHT_POWER;

/** A lamp's life at `ratio` times its own voltage, against its life at its own. */
export const lifeAt = (ratio: number) => ratio ** LIFE_POWER;

/** How many times its own voltage each lamp left gets. */
function ratioOf(s: Setup): number {
  const left = s.lamps - s.failed;
  let low = 1;
  let high = s.lamps / left;
  if (s.bridge === 0 || s.failed === 0) return high;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (left * middle + s.failed * s.bridge * middle ** CURRENT_POWER > s.lamps) high = middle;
    else low = middle;
  }
  return (low + high) / 2;
}

export function figures(s: Setup): LightstringFigures {
  check(s);
  const left = s.lamps - s.failed;
  const ratio = ratioOf(s);
  const lampV = s.supply_v / s.lamps;
  const light = lightAt(ratio);
  const wholeA = (s.lamps * s.lamp_w) / s.supply_v;
  return {
    lamp_v: lampV,
    left_v: ratio * lampV,
    ratio,
    rough: ratio > RULE_UP_TO + 1e-9,
    light,
    life: lifeAt(ratio),
    string_light: (left * light) / s.lamps,
    whole_a: wholeA,
    bridged_a: wholeA * ratio ** CURRENT_POWER,
    parallel_a: (left * s.lamp_w) / s.supply_v,
  };
}
