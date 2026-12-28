/**
 * The pins that are music, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/music_box.py` — the
 * drum's places, the comb with the fewest teeth that never meet a pin too soon, the teeth's tones and lengths, the air brake —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader sets pins while the drum turns. The page's start comes with the defaults. A change to the model is made
 * in Python first.
 */

export const STEPS = 16;
export const SCALE: readonly number[] = [0, 2, 4, 5, 7, 9, 11, 12];
export const NOTES = SCALE.length;
const A4_HZ = 440;
const LOWEST = 3;
export const TURN_S: readonly [number, number] = [8, 30];
export const REST_S: readonly [number, number] = [0.25, 1.5];
const CANTILEVER = 3.516;
const YOUNGS_PA = 200e9;
const DENSITY_KG_M3 = 7900;
const THICK_M = 0.0005;
const GEARS = 5.75 * 6.3 * 24;
const ROUNDING = 1e-9;

export type Tune = "twinkle" | "jacques" | "scale" | "roll";

/** A tune with one note at most in each place. */
const row = (...notes: (number | null)[]): readonly number[] =>
  notes.flatMap((note, step) => (note === null ? [] : [step * NOTES + note]));

export const TUNES: Record<Tune, readonly number[]> = {
  twinkle: row(0, 0, 4, 4, 5, 5, 4, null, 3, 3, 2, 2, 1, 1, 0, null),
  jacques: row(0, 1, 2, 0, 0, 1, 2, 0, 2, 3, 4, null, 2, 3, 4, null),
  scale: row(0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 0, null),
  roll: row(...Array.from({ length: STEPS }, () => 4)),
};

/** The engine's `Box`: a turn of the drum, s, how long a tooth must be left alone, s, and whether a note may have spare teeth. */
export interface Box {
  turn_s: number;
  rest_s: number;
  spare: boolean;
}

/** The engine's `Comb`: the teeth of each note, which of them each pin plucks, and whether it finds it still swinging. */
export interface Comb {
  teeth: number[];
  plucks: number[];
  caught: boolean[];
}

/** The engine's `MusicBoxFigures`. */
export interface MusicBoxFigures {
  step_s: number;
  pins: number;
  teeth: number;
  spare: number;
  caught: number;
  soonest_s: number | null;
  fly_rpm: number;
  tones_hz: number[];
  lengths_mm: number[];
}

function check(box: Box): void {
  for (const [name, value, [low, high]] of [
    ["turn_s", box.turn_s, TURN_S],
    ["rest_s", box.rest_s, REST_S],
  ] as const) {
    if (!(low <= value && value <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

/** For each note the places its pins stand in, in the drum's order. */
function tracks(pins: readonly number[]): number[][] {
  if (!pins.every(Number.isInteger)) throw new Error("a pin's place is a whole number");
  if (!pins.every((pin) => 0 <= pin && pin < STEPS * NOTES)) throw new Error("a pin's place is 0 to 127");
  if (pins.some((pin, n) => n > 0 && pin <= pins[n - 1])) throw new Error("the pins are listed in order, each once");
  return SCALE.map((_, note) => pins.filter((pin) => pin % NOTES === note).map((pin) => Math.floor(pin / NOTES)));
}

/** How many places apart two pins still come too soon after one another. */
const reachOf = (box: Box) => Math.ceil(((box.rest_s * STEPS) / box.turn_s) * (1 - ROUNDING)) - 1;

function apart(a: number, b: number): number {
  const ahead = Math.abs(a - b);
  return Math.min(ahead, STEPS - ahead);
}

/** The pins of one note shared out among `teeth` teeth so that no two on one tooth come too soon; null if it cannot be done. */
function shared(track: readonly number[], reach: number, teeth: number): number[] | null {
  const chosen: number[] = [];
  const place = (pin: number): boolean => {
    if (pin === track.length) return true;
    const open = Math.min(teeth, Math.max(-1, ...chosen) + 2);
    for (let tooth = 0; tooth < open; tooth += 1) {
      if (!chosen.every((t, n) => t !== tooth || apart(track[n], track[pin]) > reach)) continue;
      chosen.push(tooth);
      if (place(pin + 1)) return true;
      chosen.pop();
    }
    return false;
  };
  return place(0) ? chosen : null;
}

/** The comb for a tune: with spare teeth the fewest that never meet a pin too soon, without them one tooth a note. */
export function comb(box: Box, pins: readonly number[]): Comb {
  check(box);
  const reach = reachOf(box);
  const teeth: number[] = [];
  const plucks = new Map<number, number>();
  const caught = new Map<number, boolean>();
  tracks(pins).forEach((track, note) => {
    let many = 1;
    let shares: number[] | null = track.map(() => 0);
    if (box.spare) {
      shares = shared(track, reach, many);
      while (shares === null) {
        many += 1;
        shares = shared(track, reach, many);
      }
    }
    const given = shares;
    teeth.push(many);
    track.forEach((at, n) => {
      const pin = at * NOTES + note;
      plucks.set(pin, given[n]);
      caught.set(
        pin,
        track.some((other, k) => {
          const back = (at - other + STEPS) % STEPS;
          return given[k] === given[n] && back > 0 && back <= reach;
        }),
      );
    });
  });
  return {
    teeth,
    plucks: pins.map((pin) => plucks.get(pin) ?? 0),
    caught: pins.map((pin) => caught.get(pin) ?? false),
  };
}

const toneHz = (note: number) => A4_HZ * 2 ** ((LOWEST + SCALE[note]) / 12);

const lengthMm = (hz: number) =>
  1000 * Math.sqrt((CANTILEVER / (2 * Math.PI * hz)) * THICK_M * Math.sqrt(YOUNGS_PA / (12 * DENSITY_KG_M3)));

/** The page's numbers for a tune on the drum. */
export function figures(box: Box, pins: readonly number[]): MusicBoxFigures {
  const made = comb(box, pins);
  const step = box.turn_s / STEPS;
  const gaps = tracks(pins)
    .filter((track) => track.length > 1)
    .flatMap((track) => track.map((at, n) => (track[(n + 1) % track.length] - at + STEPS) % STEPS));
  const tones = SCALE.map((_, note) => toneHz(note));
  const teeth = made.teeth.reduce((sum, many) => sum + many, 0);
  return {
    step_s: step,
    pins: pins.length,
    teeth,
    spare: teeth - NOTES,
    caught: made.caught.filter(Boolean).length,
    soonest_s: gaps.length > 0 ? Math.min(...gaps) * step : null,
    fly_rpm: (60 / box.turn_s) * GEARS,
    tones_hz: tones,
    lengths_mm: tones.map(lengthMm),
  };
}
