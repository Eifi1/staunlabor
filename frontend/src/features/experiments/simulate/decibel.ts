/**
 * Ten violins, twice as loud, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/sound_level.py`, held to it by
 * `simulate.test.ts`: the level of so many violins at a distance, what one more
 * adds, and how many times as loud that is by three people's rules.
 *
 * Why here: the reader adds violins and walks off, and the drawing follows at
 * once. Closed forms, no time loop. A change to the model is made in Python
 * first. Not ported: what the sources tell and only the text uses.
 */

export type Rule = "warren" | "stevens" | "poulton";
/** How many decibels make a sound twice as loud, by whom one asks. */
export const RULES: Readonly<Record<Rule, number>> = { warren: 6, stevens: 10, poulton: 11.5 };

/** The sound power of one violin played forte, W, and the intensity of 0 dB, W/m². */
export const VIOLIN_W = 0.8e-3;
export const QUIET_W_M2 = 1e-12;
/** The violin everything is compared with stands this far off, m. */
export const COMPARED_M = 10;
/** The change of level just noticed, dB. */
export const NOTICED_DB = 1;
export const PLAYERS: readonly [number, number] = [1, 100];
export const DISTANCE_M: readonly [number, number] = [1, 50];

/** The engine's `Players`: how many violins, how far off, and whose rule. */
export interface Players {
  players: number;
  distance_m: number;
  rule: Rule;
}

/** The engine's `DecibelFigures`. */
export interface DecibelFigures {
  level_db: number;
  gain_db: number;
  step_db: number;
  step_heard: boolean;
  more_db: number;
  loudness: number;
  doubling_db: number;
  double_players: number;
  half_distance: number;
}

/** The engine's `Players.__post_init__`: the same bounds, the same refusals. */
function checkPlayers({ players, distance_m, rule }: Players): void {
  if (!(Number.isInteger(players) && players >= PLAYERS[0] && players <= PLAYERS[1])) {
    throw new Error(`the violins are a whole number from ${PLAYERS[0]} to ${PLAYERS[1]}`);
  }
  if (!(distance_m >= DISTANCE_M[0] && distance_m <= DISTANCE_M[1])) {
    throw new Error(`the distance in m is ${DISTANCE_M[0]} to ${DISTANCE_M[1]}`);
  }
  if (!Object.hasOwn(RULES, rule)) throw new Error("the rule is Warren's, Stevens' or Poulton's");
}

/** The level of so many violins at that distance in the open, dB. */
export function levelDb(players: number, distanceM: number): number {
  return 10 * Math.log10((players * VIOLIN_W) / (4 * Math.PI * distanceM ** 2) / QUIET_W_M2);
}

/** What so many equal sounds have over one, dB. */
export function gainDb(players: number): number {
  return 10 * Math.log10(players);
}

/** What one more adds to so many, dB. */
export function stepDb(players: number): number {
  return 10 * Math.log10(1 + 1 / players);
}

/** How many times as loud a sound `moreDb` higher is, if `doublingDb` make it twice as loud. */
export function loudnessTimes(moreDb: number, doublingDb: number): number {
  return 2 ** (moreDb / doublingDb);
}

/** The figures of one setting. */
export function figures(p: Players): DecibelFigures {
  checkPlayers(p);
  const doubling = RULES[p.rule];
  const more = levelDb(p.players, p.distance_m) - levelDb(1, COMPARED_M);
  const step = stepDb(p.players);
  return {
    level_db: levelDb(p.players, p.distance_m),
    gain_db: gainDb(p.players),
    step_db: step,
    step_heard: step >= NOTICED_DB,
    more_db: more,
    loudness: loudnessTimes(more, doubling),
    doubling_db: doubling,
    double_players: 10 ** (doubling / 10),
    half_distance: 10 ** (doubling / 20),
  };
}
