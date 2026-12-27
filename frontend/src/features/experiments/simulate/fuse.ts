/**
 * The wire that gives itself up, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/blowing_fuse.py` — the heat balance of a bare copper wire and of the cable
 * behind it under one current, solved in closed form, and which of the two reaches its end first — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the warming is drawn while it happens, and the curves follow the sliders. Closed forms, no time loop. A
 * change to the model is made in Python first.
 */

const DENSITY = 8935;
const HEAT = 24.44 / 0.063546;
const RESISTIVITY = 1 / 58.0e6;
const RISE = 0.00393;
/** Copper's melting point, °C. */
export const MELTS_C = 1084.62;
const FUSION = 13_260 / 0.063546;
/** The room, °C. */
export const ROOM_C = 20;
const PREECE = 10_244;
const INCH_M = 0.0254;
/** The cables: the copper's cross-section, mm², and the current that brings it to 70 °C in air at 30 °C, A. */
const CABLES = { 1.5: 19.5, 2.5: 25 } as const;
const RATED_AIR_C = 30;
/** What the cable's insulation bears for good, and in a short circuit at most, °C. */
export const LASTING_C = 70;
export const SHORT_C = 160;
/** The settings' ends: the wire's diameter, mm, and the current, A. */
export const THINNEST_MM = 0.3;
export const THICKEST_MM = 1.5;
export const LEAST_A = 5;
export const MOST_A = 1000;

export type CableSize = keyof typeof CABLES;

/** The engine's `Setup`: the wire's diameter, mm, the cable's copper, mm², and the current, A. */
export interface Setup {
  wire_mm: number;
  cable_mm2: CableSize;
  current_a: number;
}

/** The engine's `FuseFigures`. */
export interface FuseFigures {
  wire_bears_a: number;
  cable_lasting_a: number;
  cable_bears_a: number;
  melt_s: number | null;
  cable_s: number | null;
  melt_a2s: number | null;
  cable_a2s: number | null;
  wire_rest_c: number | null;
  cable_rest_c: number | null;
  first: "wire" | "cable" | "none";
  over_s: number;
  melting_more: number;
}

/** A metre of conductor: J/K, Ω at room temperature, and W/K lost. */
interface Body {
  heat: number;
  ohm: number;
  loss: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(setup: Setup): void {
  if (!(setup.wire_mm >= THINNEST_MM && setup.wire_mm <= THICKEST_MM)) {
    throw new Error(`the wire is ${THINNEST_MM} to ${THICKEST_MM} mm thick`);
  }
  if (!(setup.cable_mm2 in CABLES)) throw new Error("the cable has 1.5 or 2.5 mm² of copper");
  if (!(setup.current_a >= LEAST_A && setup.current_a <= MOST_A)) {
    throw new Error(`the current is ${LEAST_A} to ${MOST_A} A`);
  }
}

function copper(areaM2: number): [number, number] {
  return [DENSITY * HEAT * areaM2, RESISTIVITY / areaM2];
}

/** `a·d^(3/2)`: the current that just melts a bare copper wire in air, given all the time it wants, A. */
function preeceA(wireMm: number): number {
  return PREECE * (wireMm / 1000 / INCH_M) ** 1.5;
}

/** The wire, its loss set by Preece's current. */
function wire(setup: Setup): Body {
  const [heat, ohm] = copper((Math.PI / 4) * (setup.wire_mm / 1000) ** 2);
  const top = MELTS_C - ROOM_C;
  return { heat, ohm, loss: (preeceA(setup.wire_mm) ** 2 * ohm * (1 + RISE * top)) / top };
}

/** The cable, its loss set by the table's current. */
function cable(setup: Setup): Body {
  const [heat, ohm] = copper(setup.cable_mm2 / 1e6);
  const hot = 1 + RISE * (LASTING_C - ROOM_C);
  return { heat, ohm, loss: (CABLES[setup.cable_mm2] ** 2 * ohm * hot) / (LASTING_C - RATED_AIR_C) };
}

/** `θ′ = a − b·θ`: the first warming, K/s, and how fast it slackens, 1/s; `b` below naught runs away. */
function rates(body: Body, currentA: number): [number, number] {
  const power = currentA * currentA * body.ohm;
  return [power / body.heat, (body.loss - power * RISE) / body.heat];
}

/** The temperature so long after switching on, °C. */
function warmth(body: Body, currentA: number, seconds: number): number {
  const [a, b] = rates(body, currentA);
  if (Math.abs(b * seconds) < 1e-9) return ROOM_C + a * seconds;
  return ROOM_C - (a * Math.expm1(-b * seconds)) / b;
}

/** How long the current needs to bring it to a temperature, s; `null` where it never does. */
function timeTo(body: Body, currentA: number, celsius: number): number | null {
  const [a, b] = rates(body, currentA);
  const share = (b * (celsius - ROOM_C)) / a;
  if (share >= 1) return null;
  if (Math.abs(share) < 1e-9) return (celsius - ROOM_C) / a;
  return -Math.log1p(-share) / b;
}

/** Where the temperature would come to rest, °C; `null` where it runs away. */
function restC(body: Body, currentA: number): number | null {
  const [a, b] = rates(body, currentA);
  return b > 0 ? ROOM_C + a / b : null;
}

/** The current that holds it at a temperature for ever, A. */
function bearsA(body: Body, celsius: number): number {
  const top = celsius - ROOM_C;
  return Math.sqrt((body.loss * top) / (body.ohm * (1 + RISE * top)));
}

/** The wire's and the cable's temperature so long after switching on, °C; still once the run is over. */
export function temperatures(setup: Setup, seconds: number): [number, number] {
  if (!(seconds >= 0 && Number.isFinite(seconds))) throw new Error("the time is naught or more");
  const shown = figures(setup);
  if (shown.first === "none" && seconds >= shown.over_s && shown.wire_rest_c && shown.cable_rest_c) {
    return [shown.wire_rest_c, shown.cable_rest_c];
  }
  const at = Math.min(seconds, shown.over_s);
  return [warmth(wire(setup), setup.current_a, at), warmth(cable(setup), setup.current_a, at)];
}

export function figures(setup: Setup): FuseFigures {
  check(setup);
  const fuse = wire(setup);
  const line = cable(setup);
  const amps = setup.current_a;
  const melt = timeTo(fuse, amps, MELTS_C);
  const burnt = timeTo(line, amps, SHORT_C);
  let first: FuseFigures["first"];
  let over: number;
  if (melt !== null && (burnt === null || melt <= burnt)) {
    [first, over] = ["wire", melt];
  } else if (burnt !== null) {
    [first, over] = ["cable", burnt];
  } else {
    [first, over] = ["none", 5 / Math.min(rates(fuse, amps)[1], rates(line, amps)[1])];
  }
  const grown = RISE * (MELTS_C - ROOM_C);
  return {
    wire_bears_a: preeceA(setup.wire_mm),
    cable_lasting_a: bearsA(line, LASTING_C),
    cable_bears_a: bearsA(line, SHORT_C),
    melt_s: melt,
    cable_s: burnt,
    melt_a2s: melt === null ? null : amps * amps * melt,
    cable_a2s: burnt === null ? null : amps * amps * burnt,
    wire_rest_c: restC(fuse, amps),
    cable_rest_c: restC(line, amps),
    first,
    over_s: over,
    melting_more: (FUSION * RISE) / (HEAT * (1 + grown) * Math.log1p(grown)),
  };
}
