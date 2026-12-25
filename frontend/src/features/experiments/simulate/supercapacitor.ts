/**
 * Full in seconds, empty in minutes, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/supercapacitor.py` — a supercapacitor cell and ten lithium-ion cells of nearly
 * the same weight, filled or emptied at one power, how long each takes and how full each is on the way — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the levels are drawn while they move, and the curves are asked at sixty powers. Closed forms, no time
 * loop. A change to the model is made in Python first.
 */

const FARAD = 3000;
const CAP_OHM = 0.00023;
const CAP_V = 2.7;
const EMPTY = 0.5;
const FULL = 0.995;
/** How many battery cells weigh nearly as much as the capacitor. */
export const CELLS = 10;
const CELL_AH = 2.8;
const CELL_WH = 10.3;
const CELL_OHM = 0.02;
const CELL_OUT_A = 35;
const CELL_IN_A = 8.4;
/** The settings' ends: the power, W. */
export const LEAST_W = 10;
export const MOST_W = 2000;

const HOUR = 3600;
const BATTERY_V = CELL_WH / CELL_AH;
const BATTERY_OHM = CELL_OHM / CELLS;

/** The engine's `Setup`: whether both are filled or drained, and at what power, W. */
export interface Setup {
  task: "fill" | "drain";
  power_w: number;
}

/** The engine's `SupercapacitorFigures`. */
export interface SupercapacitorFigures {
  cap_holds_wh: number;
  cap_usable_wh: number;
  battery_holds_wh: number;
  cap_s: number;
  battery_s: number | null;
  cap_wh: number;
  battery_wh: number;
  battery_w: number;
  battery_most_w: number;
  matched_w: number;
}

/** The engine's `Moment`: how full each is, 0 to 1, and the voltage at its terminals, V. */
export interface Moment {
  cap_level: number;
  battery_level: number;
  cap_v: number;
  battery_v: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(setup: Setup): void {
  if (setup.task !== "fill" && setup.task !== "drain") throw new Error("the stores are filled or drained");
  if (!(setup.power_w >= LEAST_W && setup.power_w <= MOST_W)) {
    throw new Error(`the power is ${LEAST_W} to ${MOST_W} W`);
  }
}

const sign = (setup: Setup) => (setup.task === "fill" ? 1 : -1);

/** `√(U² ∓ 4·R·P)`: twice the terminals' voltage less the inner one. */
function root(setup: Setup, volt: number): number {
  return Math.sqrt(volt * volt + sign(setup) * 4 * CAP_OHM * setup.power_w);
}

/** What the time at a steady power is a difference of, s. */
function primitive(setup: Setup, volt: number): number {
  const r = root(setup, volt);
  const bent = volt * r + sign(setup) * 4 * CAP_OHM * setup.power_w * Math.log(volt + r);
  return (FARAD / (4 * setup.power_w)) * (volt * volt + bent);
}

/** The capacitor's inner voltage at the start and where the steady power ends, V. */
function ends(setup: Setup): [number, number] {
  const low = EMPTY * CAP_V;
  if (setup.task === "fill") return [low, Math.min(FULL * CAP_V, CAP_V - (CAP_OHM * setup.power_w) / CAP_V)];
  return [CAP_V, low + (CAP_OHM * setup.power_w) / low];
}

function steadyS(setup: Setup): number {
  const [start, end] = ends(setup);
  return Math.abs(primitive(setup, end) - primitive(setup, start));
}

/** How long the capacitor takes, s. */
function capS(setup: Setup): number {
  const steady = steadyS(setup);
  if (setup.task === "drain") return steady;
  return steady + CAP_OHM * FARAD * Math.log((CAP_V - ends(setup)[1]) / (CAP_V * (1 - FULL)));
}

/** What goes through the capacitor's terminals, Wh. */
function capWh(setup: Setup): number {
  let joule = setup.power_w * steadyS(setup);
  if (setup.task === "fill") joule += CAP_V * FARAD * (FULL * CAP_V - ends(setup)[1]);
  return joule / HOUR;
}

/** The greatest current the battery may take or give, A, and the power at its terminals then, W. */
function batteryMost(setup: Setup): [number, number] {
  const amps = CELLS * (setup.task === "fill" ? CELL_IN_A : CELL_OUT_A);
  return [amps, amps * (BATTERY_V + sign(setup) * amps * BATTERY_OHM)];
}

/** The battery's current, A: held at its limit on filling, naught where the load asks for too much. */
function batteryA(setup: Setup): number {
  const [amps, watt] = batteryMost(setup);
  if (setup.power_w > watt) return setup.task === "fill" ? amps : 0;
  const s = sign(setup);
  const r = Math.sqrt(BATTERY_V ** 2 + s * 4 * BATTERY_OHM * setup.power_w);
  return (s * (r - BATTERY_V)) / (2 * BATTERY_OHM);
}

/** The voltage at the battery's terminals, V. */
function batteryV(setup: Setup): number {
  return BATTERY_V + sign(setup) * batteryA(setup) * BATTERY_OHM;
}

const heldWh = (volt: number) => (FARAD * volt * volt) / 2 / HOUR;

export function figures(setup: Setup): SupercapacitorFigures {
  check(setup);
  const amps = batteryA(setup);
  const volt = batteryV(setup);
  return {
    cap_holds_wh: heldWh(CAP_V),
    cap_usable_wh: heldWh(CAP_V) - heldWh(EMPTY * CAP_V),
    battery_holds_wh: CELLS * CELL_WH,
    cap_s: capS(setup),
    battery_s: amps ? (CELLS * CELL_AH * HOUR) / amps : null,
    cap_wh: capWh(setup),
    battery_wh: amps ? CELLS * CELL_AH * volt : 0,
    battery_w: amps * volt,
    battery_most_w: batteryMost(setup)[1],
    matched_w: (CAP_V * CAP_V) / (4 * CAP_OHM),
  };
}

/** The capacitor's inner voltage so long after the start, V. */
function insideV(setup: Setup, seconds: number): number {
  const [start, end] = ends(setup);
  const steady = steadyS(setup);
  if (seconds >= steady) {
    if (setup.task === "drain") return end;
    const past = Math.min(seconds, capS(setup)) - steady;
    return CAP_V - (CAP_V - end) * Math.exp(-past / (CAP_OHM * FARAD));
  }
  const begun = primitive(setup, start);
  let low = 0;
  let high = 1;
  for (let i = 0; i < 50; i++) {
    const middle = (low + high) / 2;
    if (Math.abs(primitive(setup, start + (end - start) * middle) - begun) < seconds) low = middle;
    else high = middle;
  }
  return start + ((end - start) * (low + high)) / 2;
}

/** How full each is so long after the start, and its voltage; each stands still once it is done. */
export function moment(setup: Setup, seconds: number): Moment {
  check(setup);
  if (!(seconds >= 0 && Number.isFinite(seconds))) throw new Error("the time is naught or more");
  const volt = insideV(setup, seconds);
  const low = heldWh(EMPTY * CAP_V);
  const done = (seconds * batteryA(setup)) / (CELLS * CELL_AH * HOUR);
  return {
    cap_level: (heldWh(volt) - low) / (heldWh(CAP_V) - low),
    battery_level: setup.task === "fill" ? Math.min(1, done) : Math.max(0, 1 - done),
    cap_v: Math.min(CAP_V, (volt + root(setup, volt)) / 2),
    battery_v: batteryV(setup),
  };
}
