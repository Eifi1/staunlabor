/**
 * Why the clarinet sounds so low, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/reed_clarinet.py` (the tubes' tones, the
 * pulse running to and fro, the reed as a valve and the wave it keeps going),
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the clarinet's length and the breath, and the pulses
 * run at the frame's clock. A change to the model is made in Python first.
 */

export const SOUND_M_S = 350.0;
export const COMPARED_M = 0.6;
export const BORE_RADIUS_M = 0.0075;
export const WALL_LOSS = 3e-5;
export const ROUNDING = 0.25;
export const STEPS = 60;
export const PERIODS = 120;
export const HALVINGS = 40;
export const PARTIALS = 9;
export const SHORTEST_M = 0.2;
export const LONGEST_M = 0.7;
export const SOFTEST = 0.1;
export const HARDEST = 1.2;
export const NARROWEST = 0.1;
export const WIDEST = 0.5;
export const TUBES = ["flute", "clarinet", "cone"] as const;

export type Tube = (typeof TUBES)[number];

/** The engine's `Setup`: the clarinet's length, m, the mouth's pressure over the one that shuts the reed, and ζ. */
export interface Setup {
  length_m: number;
  blow: number;
  opening: number;
}

/** The engine's `Pulse`: where it is, pressed or thinned air, and how many times it has come home as it left. */
export interface Pulse {
  at: number;
  sign: number;
  cycles: number;
}

/** The engine's `ClarinetFigures`. */
export interface ClarinetFigures {
  flute_hz: number;
  tone_hz: number;
  below_semitones: number;
  flute_next_hz: number;
  next_hz: number;
  threshold: number;
  state: "hiss" | "sounds" | "shut";
  wave: number[];
  swing: number;
  shut_share: number;
  partials: number[];
}

const within = (x: number, lo: number, hi: number) => x >= lo && x <= hi;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!within(s.length_m, SHORTEST_M, LONGEST_M)) {
    throw new Error(`the clarinet is ${SHORTEST_M} to ${LONGEST_M} m long`);
  }
  if (!within(s.blow, SOFTEST, HARDEST)) {
    throw new Error(`the mouth presses with ${SOFTEST} to ${HARDEST} times what shuts the reed`);
  }
  if (!within(s.opening, NARROWEST, WIDEST)) {
    throw new Error(`the reed's opening lies between ${NARROWEST} and ${WIDEST}`);
  }
}

/** `n·c/(2L)`: a tube open at both ends, and a cone shut at its tip. */
export const openHz = (lengthM: number, n: number) => (n * SOUND_M_S) / (2 * lengthM);

/** `(2n − 1)·c/(4L)`: a tube shut at one end. */
export const closedHz = (lengthM: number, n: number) => ((2 * n - 1) * SOUND_M_S) / (4 * lengthM);

/** The engine's `pulse`: a pulse of pressed air that has run `laps` lengths of its tube. */
export function pulse(tube: Tube, laps: number): Pulse {
  if (!TUBES.includes(tube)) throw new Error("the pulse runs in the flute, the clarinet or the cone");
  if (!(Number.isFinite(laps) && laps >= 0)) throw new Error("a pulse has run no lap or more");
  const lap = Math.floor(laps);
  const way = laps - lap;
  const at = lap % 2 === 0 ? way : 1 - way;
  if (tube === "clarinet") {
    // Turned over at the far end only.
    return { at, sign: lap % 4 === 0 || lap % 4 === 3 ? 1 : -1, cycles: Math.floor(lap / 4) };
  }
  return { at, sign: lap % 2 === 0 ? 1 : -1, cycles: Math.floor(lap / 2) };
}

const wallLoss = (lengthM: number) => ((WALL_LOSS * Math.sqrt(closedHz(lengthM, 1))) / BORE_RADIUS_M) * lengthM;

function threshold(s: Setup): number {
  const t = Math.tanh(wallLoss(s.length_m)) / s.opening;
  return (t + Math.sqrt(3 + t * t)) ** 2 / 9;
}

function flow(across: number, opening: number): number {
  if (across >= 1) return 0;
  const through = opening * (1 - across) * Math.sqrt(Math.abs(across));
  return across > 0 ? through : -through;
}

function pressure(blow: number, opening: number, back: number): number {
  let low = Math.min(back, blow);
  let high = Math.max(back, blow);
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (middle - back > flow(blow - middle, opening)) high = middle;
    else low = middle;
  }
  return (low + high) / 2;
}

function mouthpiece(s: Setup): number[] {
  const kept = Math.exp(-2 * wallLoss(s.length_m));
  const side = kept * ROUNDING;
  const centre = kept * (1 - 2 * ROUNDING);
  const count = 2 * STEPS * PERIODS;
  // What left for the far end, from the start on; before it, nothing had.
  const sent = new Float64Array(count + STEPS + 2);
  const wave: number[] = [];
  for (let i = 0; i < count; i++) {
    const coming = -side * sent[i + 1] - centre * sent[i + 2] - side * sent[i + 3];
    const p = pressure(s.blow, s.opening, 2 * coming);
    sent[i + STEPS + 2] = p - coming;
    if (i >= count - 2 * STEPS) wave.push(p);
  }
  return wave;
}

function partials(wave: number[]): number[] {
  const size = Array.from({ length: PARTIALS }, (_, k) => {
    const turn = (2 * Math.PI * (k + 1)) / wave.length;
    let across = 0;
    let up = 0;
    wave.forEach((p, i) => {
      across += p * Math.cos(turn * i);
      up += p * Math.sin(turn * i);
    });
    return Math.hypot(across, up);
  });
  return size.map((one) => one / size[0]);
}

function stateOf(blow: number, least: number): ClarinetFigures["state"] {
  if (blow >= 1) return "shut";
  return blow > least ? "sounds" : "hiss";
}

/** The engine's `figures`: the page's numbers for one clarinet and one breath. */
export function figures(s: Setup): ClarinetFigures {
  checkSetup(s);
  const least = threshold(s);
  const state = stateOf(s.blow, least);
  const wave = mouthpiece(s);
  const tone = closedHz(s.length_m, 1);
  const flute = openHz(COMPARED_M, 1);
  const shut = wave.filter((p) => s.blow - p >= 1).length / wave.length;
  return {
    flute_hz: flute,
    tone_hz: tone,
    below_semitones: 12 * Math.log2(flute / tone),
    flute_next_hz: openHz(COMPARED_M, 2),
    next_hz: closedHz(s.length_m, 2),
    threshold: least,
    state,
    wave,
    swing: Math.max(...wave) - Math.min(...wave),
    // A reed shut from the start stays so; exactly at the edge the halvings would leave it a hair open.
    shut_share: state === "shut" ? 1 : shut,
    partials: state === "sounds" ? partials(wave) : [],
  };
}
