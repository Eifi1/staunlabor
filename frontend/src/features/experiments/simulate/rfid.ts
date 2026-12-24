/**
 * The card without a battery, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rfid_card.py`: the field on the axis of the reader's
 * loop, the voltage it induces in the card's coil, what the chip gets of it with and without the
 * capacitor, the regulator, how far the card works, and how far its answer moves the voltage on
 * the reader's loop. Held to the engine by `simulate.test.ts`.
 *
 * Why here: the card glides and the reader moves the sliders, and the drawings follow at once.
 * Closed forms, no time loop. A change to the model is made in Python first.
 */

export const MU_0 = 4e-7 * Math.PI;
export const FREQ_HZ = 13.56e6;
export const OMEGA = 2 * Math.PI * FREQ_HZ;
export const FIELD_MAX = 7.5;
export const CARD_TURNS = 4;
export const CARD_M2 = 0.076 * 0.045;
export const CARD_H = 3.5e-6;
export const CARD_OHM = 3.0;
export const CHIP_OHM = 1000.0;
export const CHIP_V = 3.0;
export const ANSWER_OHM = 400.0;
export const WIRE_M = 0.0005;

export type CardCircuit = "tuned" | "bare";

/** The engine's `Setup`: how far the card is, its tilt, the reader's loop (radius) and ampere-turns,
 *  whether the card has its capacitor and what that tunes it to. */
export interface Setup {
  distance_cm: number;
  tilt_deg: number;
  loop_cm: number;
  amp_turns: number;
  circuit: CardCircuit;
  tuned_mhz: number;
}

/** The engine's `RfidFigures`. */
export interface RfidFigures {
  field_a_m: number;
  centre_a_m: number;
  induced_v: number;
  gain: number;
  chip_v: number;
  awake: boolean;
  need_a_m: number | null;
  reach_cm: number | null;
  needed_amp_turns: number | null;
  power_mw: number;
  capacitance_pf: number | null;
  answer_share: number;
}

/** A complex number: its real and its imaginary part. */
type Complex = readonly [number, number];

const plus = (a: Complex, b: Complex): Complex => [a[0] + b[0], a[1] + b[1]];
const times = (a: Complex, b: Complex): Complex => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const size = (a: Complex) => Math.hypot(a[0], a[1]);
const inverse = (a: Complex): Complex => {
  const square = a[0] ** 2 + a[1] ** 2;
  return [a[0] / square, -a[1] / square];
};

const COIL: Complex = [CARD_OHM, OMEGA * CARD_H];

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (s.circuit !== "tuned" && s.circuit !== "bare") throw new Error("a card is tuned or bare");
  const bounds: [string, number, number, number][] = [
    ["the distance, cm,", s.distance_cm, 0, 100],
    ["the tilt, degrees,", s.tilt_deg, 0, 90],
    ["the loop's radius, cm,", s.loop_cm, 1, 200],
    ["the ampere-turns", s.amp_turns, 0.01, 1000],
    ["the card's tuning, MHz,", s.tuned_mhz, 5, 40],
  ];
  for (const [name, value, low, high] of bounds) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
}

/** `H = N·I·a²/(2·(a² + x²)^(3/2))`: the field on the loop's axis. */
export function fieldAM(ampTurns: number, loopM: number, distanceM: number): number {
  return (ampTurns * loopM ** 2) / (2 * (loopM ** 2 + distanceM ** 2) ** 1.5);
}

/** The same turned round: the ampere-turns that make `field` at `distanceM`. */
export function ampTurnsFor(field: number, loopM: number, distanceM: number): number {
  return (2 * field * (loopM ** 2 + distanceM ** 2) ** 1.5) / loopM ** 2;
}

function capacitanceF(tunedMhz: number): number {
  return 1 / ((2 * Math.PI * tunedMhz * 1e6) ** 2 * CARD_H);
}

/** `ωC`, naught without the capacitor. */
function susceptance(s: Setup): number {
  return s.circuit === "tuned" ? OMEGA * capacitanceF(s.tuned_mhz) : 0;
}

/** `|U/u|`: how many times the induced voltage the chip gets. */
function gain(s: Setup, siemens: number): number {
  return 1 / size(plus([1, 0], times(COIL, [siemens, susceptance(s)])));
}

/** The conductance at which the chip keeps `CHIP_V`; never less than the chip's own. */
function heldSiemens(s: Setup, inducedV: number): number {
  if (inducedV * gain(s, 1 / CHIP_OHM) <= CHIP_V) return 1 / CHIP_OHM;
  const a = plus([1, 0], times(COIL, [0, susceptance(s)]));
  const zz = size(COIL) ** 2;
  const half = a[0] * COIL[0] + a[1] * COIL[1];
  return (-half + Math.sqrt(half ** 2 - zz * (size(a) ** 2 - (inducedV / CHIP_V) ** 2))) / zz;
}

/** One turn of thin round wire, its current on the skin. */
function loopH(loopM: number): number {
  return MU_0 * loopM * (Math.log((8 * loopM) / WIRE_M) - 2);
}

/** `cos α`, exactly naught for a card edge-on. */
function facing(s: Setup): number {
  return s.tilt_deg === 90 ? 0 : Math.cos((s.tilt_deg * Math.PI) / 180);
}

/** How far the voltage on the reader's loop moves when the chip connects `ANSWER_OHM`, as a share of it. */
function answerShare(s: Setup, siemens: number): number {
  const mutual = MU_0 * CARD_TURNS * CARD_M2 * facing(s) * fieldAM(1, s.loop_cm / 100, s.distance_cm / 100);
  const b = susceptance(s);
  const silent = inverse(plus(COIL, inverse([siemens, b])));
  const answering = inverse(plus(COIL, inverse([siemens + 1 / ANSWER_OHM, b])));
  const change = Math.hypot(answering[0] - silent[0], answering[1] - silent[1]);
  return (OMEGA * mutual ** 2 * change) / loopH(s.loop_cm / 100);
}

/** How far off the chip still runs, cm; `null` where it does not even at the loop's middle. */
function reachCm(ampTurns: number, loopM: number, need: number | null): number | null {
  if (need === null || fieldAM(ampTurns, loopM, 0) < need) return null;
  return 100 * Math.sqrt(Math.max(0, ((ampTurns * loopM ** 2) / (2 * need)) ** (2 / 3) - loopM ** 2));
}

/** The page's numbers for one card before one reader. */
export function figures(s: Setup): RfidFigures {
  checkSetup(s);
  const [loop, x] = [s.loop_cm / 100, s.distance_cm / 100];
  const field = fieldAM(s.amp_turns, loop, x);
  const perField = Math.SQRT2 * OMEGA * MU_0 * CARD_TURNS * CARD_M2 * facing(s);
  const own = gain(s, 1 / CHIP_OHM);
  const need = perField > 0 ? CHIP_V / (perField * own) : null;
  const awake = need !== null && field >= need;
  const induced = perField * field;
  const siemens = heldSiemens(s, induced);
  const chip = awake ? CHIP_V : induced * own;
  return {
    field_a_m: field,
    centre_a_m: fieldAM(s.amp_turns, loop, 0),
    induced_v: induced,
    gain: own,
    chip_v: chip,
    awake,
    need_a_m: need,
    reach_cm: reachCm(s.amp_turns, loop, need),
    needed_amp_turns: need === null ? null : ampTurnsFor(need, loop, x),
    power_mw: (1000 * chip ** 2 * siemens) / 2,
    capacitance_pf: s.circuit === "tuned" ? 1e12 * capacitanceF(s.tuned_mhz) : null,
    answer_share: awake ? answerShare(s, siemens) : 0,
  };
}
