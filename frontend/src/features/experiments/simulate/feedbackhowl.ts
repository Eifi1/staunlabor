/**
 * The microphone that howls, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/audio_feedback.py` (which
 * tones fit into one turn between loudspeaker and microphone, what each gains in it, and how strong they are after some turns) held to
 * it by `simulate.test.ts`.
 *
 * Why here: the drawing, the sentence and the sound follow the sliders at once. A change to the model is made in Python first.
 */

const SOUND_M_S = 343.2;
const FALL_DB = 6;
const REAR_DB = -25;
/** Where every tone begins, dB against the most the loudspeaker can do. */
const START_DB = -60;
const EDGE_DB = 0.005;
/** Tones are followed up to here, Hz. */
export const TOP_HZ = 8000;

/** The engine's `Setup`. */
export interface Setup {
  distance_m: number;
  gain_db: number;
  angle_deg: number;
  pattern: "cardioid" | "omni";
  favourite_hz: number;
}

/** The sliders' ends, the engine's bounds. */
export const RANGES: Record<Exclude<keyof Setup, "pattern">, [number, number]> = {
  distance_m: [0.25, 6],
  gain_db: [-12, 12],
  angle_deg: [0, 180],
  favourite_hz: [1500, 4000],
};

/** The engine's `Figures`. */
export interface Figures {
  turn_s: number;
  spacing_hz: number;
  swings: number;
  tone_hz: number;
  loop_db: number;
  per_second_db: number;
  pattern_db: number;
  growing: number;
  state: "howls" | "edge" | "fades";
  full_turns: number | null;
  full_s: number | null;
  fade_s: number | null;
  silent_m: number;
}

function checkSetup(setup: Setup): void {
  for (const [name, [low, high]] of Object.entries(RANGES) as [keyof typeof RANGES, [number, number]][]) {
    if (!(setup[name] >= low && setup[name] <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
  if (setup.pattern !== "cardioid" && setup.pattern !== "omni") throw new Error("pattern must be cardioid or omni");
}

/** How long the sound is on its way, s. */
const turnS = (setup: Setup): number => setup.distance_m / SOUND_M_S;

function patternDb(setup: Setup): number {
  if (setup.pattern === "omni") return 0;
  const heard = (1 + Math.cos((setup.angle_deg * Math.PI) / 180)) / 2;
  return heard > 0 ? Math.max(REAR_DB, 20 * Math.log10(heard)) : REAR_DB;
}

/** The tones of which a whole number of swings fits into one turn, up to `TOP_HZ`, Hz. */
export function tones(setup: Setup): number[] {
  checkSetup(setup);
  const turn = turnS(setup);
  return Array.from({ length: Math.floor(TOP_HZ * turn) }, (_, i) => (i + 1) / turn);
}

/** What a tone gains in one turn, dB; less than naught: it loses. */
export function loopDb(setup: Setup, hz: number): number {
  if (!(Number.isFinite(hz) && hz > 0)) throw new Error("hz must be more than naught");
  const beside = FALL_DB * Math.log2(hz / setup.favourite_hz) ** 2;
  return setup.gain_db - 20 * Math.log10(setup.distance_m) + patternDb(setup) - beside;
}

/** What the strongest fitting tone gains in a turn, dB, and its number of swings; of two alike the lower. */
function strongest(setup: Setup): [number, number] {
  const loops = tones(setup).map((hz) => loopDb(setup, hz));
  const best = Math.max(...loops);
  return [best, loops.indexOf(best) + 1];
}

/** How strong each of `tones` is after `turns` turns, dB against the loudspeaker's limit. */
export function levels(setup: Setup, turns: number): number[] {
  if (!(Number.isFinite(turns) && turns >= 0)) throw new Error("turns must be naught or more");
  const [best] = strongest(setup);
  const over = Math.max(0, START_DB + turns * best);
  return tones(setup).map((hz) => START_DB + turns * loopDb(setup, hz) - over);
}

/** The page's numbers for `setup`. */
export function figures(setup: Setup): Figures {
  const [best, swings] = strongest(setup);
  const turn = turnS(setup);
  const rate = best / turn;
  const pattern = patternDb(setup);
  const howls = best > EDGE_DB;
  const fades = best < -EDGE_DB;
  const full = howls ? Math.ceil(-START_DB / best - 1e-9) : null;
  const still = fades ? "fades" : "edge";
  return {
    turn_s: turn,
    spacing_hz: 1 / turn,
    swings,
    tone_hz: swings / turn,
    loop_db: best,
    per_second_db: rate,
    pattern_db: pattern,
    growing: tones(setup).filter((hz) => loopDb(setup, hz) > EDGE_DB).length,
    state: howls ? "howls" : still,
    full_turns: full,
    full_s: full === null ? null : full * turn,
    fade_s: fades ? START_DB / rate : null,
    silent_m: 10 ** ((setup.gain_db + pattern) / 20),
  };
}
