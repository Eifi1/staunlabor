/**
 * Two metres in a cell, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/dna_length.py` — how long
 * the DNA of a nucleus is, how it fits in and how much it holds — held to it by `simulate.test.ts`.
 *
 * Why here: the thread is pulled out at 60 frames a second, and every slider changes the drawing at once. Closed forms only.
 * The page's start comes with the defaults. A change to the model is made in Python first.
 */

export const TURN_NM = 3.4;
export const PAIRS_A_TURN = 10.4;
export const THICK_NM = 2;
export const PAIRS_A_SPOOL = 200;
export const PACKED = Math.PI / (2 * Math.sqrt(3));
export const DISC_BYTES = 650 * 2 ** 20;
export const BITS_A_PAIR = 2;
export const CELLS = 3.0e12;
export const AU_M = 149_597_870_700;
export const FOOTBALL_M = 0.22;
export const LETTERS_BN: readonly [number, number] = [0.01, 400];
export const NUCLEUS_UM: readonly [number, number] = [1, 40];

/** The engine's `Thread`: pairs of letters in thousand millions, the nucleus across, and the share pulled out. */
export interface Thread {
  letters_bn: number;
  nucleus_um: number;
  pulled: number;
}

/** The engine's `ThreadFigures`. */
export interface ThreadFigures {
  length_m: number;
  out_m: number;
  out_discs: number;
  set_discs: number;
  share: number;
  narrowest_um: number;
  spools_mn: number;
  football_km: number;
  football_mm: number;
  all_au: number;
}

/** The engine's `Thread.__post_init__`: the same bounds, the same refusals. */
function checkThread(thread: Thread): void {
  const bounds: [number, readonly [number, number], string][] = [
    [thread.letters_bn, LETTERS_BN, "a nucleus here holds 0.01 to 400 thousand million pairs of letters"],
    [thread.nucleus_um, NUCLEUS_UM, "a nucleus here is 1 to 40 µm across"],
    [thread.pulled, [0, 1], "between none and all of the thread is pulled out"],
  ];
  for (const [value, [low, high], message] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(message);
  }
}

/** The page's numbers for one cell. */
export function figures(thread: Thread): ThreadFigures {
  checkThread(thread);
  const pairs = thread.letters_bn * 1e9;
  const length = ((pairs * TURN_NM) / PAIRS_A_TURN) * 1e-9;
  const nucleus = thread.nucleus_um * 1e-6;
  // 3d²L/2 is the thread's volume, as the third power of the ball it would fill.
  const cube = 1.5 * (THICK_NM * 1e-9) ** 2 * length;
  const discs = (pairs * BITS_A_PAIR) / 8 / DISC_BYTES;
  const larger = FOOTBALL_M / nucleus;
  return {
    length_m: length,
    out_m: thread.pulled * length,
    out_discs: thread.pulled * discs,
    set_discs: discs / 2,
    share: cube / nucleus ** 3,
    narrowest_um: 1e6 * Math.cbrt(cube / PACKED),
    spools_mn: pairs / PAIRS_A_SPOOL / 1e6,
    football_km: (length * larger) / 1000,
    football_mm: THICK_NM * 1e-6 * larger,
    all_au: (CELLS * length) / AU_M,
  };
}
