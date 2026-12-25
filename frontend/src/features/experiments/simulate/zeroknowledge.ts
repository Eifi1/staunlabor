/**
 * Proving without telling, in the browser: a port of `backend/staunlabor/domain/experiments/zero_knowledge.py`: the maps and who
 * borders on whom, the colours under the caps in every round, whom the lifted caps give away, the visitor's notes, a recording and
 * one made up, and a cheat's chances. Held to the engine by `simulate.test.ts`.
 *
 * Why here: every tap on a border is a round. The generator (Mulberry32) works on 32-bit numbers, so a seed gives the same rounds as
 * in the engine. A change to the model is made in Python first.
 */

export type MapName = "small" | "middle" | "large";
export type Prover = "knows" | "cheats";

/** For every country the corners of its outline, in the drawing's units. Two countries that share a side are neighbours. */
export const MAPS: Record<MapName, readonly string[]> = {
  small: [
    "8,8 117,8 92,116 8,125",
    "117,8 161,8 205,111 191,132 123,144 92,116",
    "276,8 372,8 372,109 301,120 268,96",
    "107,242 8,242 8,125 92,116 123,144",
    "239,242 107,242 123,144 191,132",
    "301,120 275,242 239,242 191,132 205,111 268,96",
    "372,109 372,242 275,242 301,120",
  ],
  middle: [
    "8,8 93,8 63,88 8,89",
    "93,8 119,8 148,88 134,111 89,115 63,88",
    "119,8 218,8 209,77 148,88",
    "218,8 281,8 298,67 284,94 231,104 209,77",
    "89,115 69,166 8,185 8,89 63,88",
    "316,145 299,169 236,177 219,156 231,104 284,94",
    "372,68 372,139 316,145 284,94 298,67",
    "133,242 8,242 8,185 69,166 131,214",
    "131,214 69,166 89,115 134,111 161,160",
    "236,177 230,242 133,242 131,214 161,160 219,156",
    "323,242 230,242 236,177 299,169",
    "372,139 372,242 323,242 299,169 316,145",
  ],
  large: [
    "8,8 57,8 57,82 8,96",
    "57,8 110,8 119,59 84,93 57,82",
    "110,8 190,8 191,41 155,74 119,59",
    "217,112 164,110 155,74 191,41 227,73",
    "76,157 53,165 8,152 8,96 57,82 84,93 93,118",
    "155,74 164,110 150,129 93,118 84,93 119,59",
    "300,98 273,130 228,129 217,112 227,73 273,55",
    "338,163 313,181 287,173 273,130 300,98 317,101",
    "372,76 372,166 338,163 317,101",
    "55,242 8,242 8,152 53,165",
    "110,242 55,242 53,165 76,157 113,186",
    "150,129 155,163 113,186 76,157 93,118",
    "177,242 110,242 113,186 155,163 181,182",
    "250,242 177,242 181,182 215,169 251,199",
    "287,173 251,199 215,169 228,129 273,130",
    "322,242 250,242 251,199 287,173 313,181",
    "372,166 372,242 322,242 313,181 338,163",
  ],
};
export const PROVERS: readonly Prover[] = ["knows", "cheats"];
export const MOST_ROUNDS = 400;
const ENOUGH_PERCENT = 1;
const SWAPS = [
  [1, 2, 3],
  [1, 3, 2],
  [2, 1, 3],
  [2, 3, 1],
  [3, 1, 2],
  [3, 2, 1],
];
const SEEDS = 2 ** 32;
/** What is drawn in a round: the swap, the cheat's wrong border, the border asked for, and a round made up. */
const DRAWN = { swap: 0, wrong: 1, ask: 2, invent: 3 };

/** The engine's `Setup`. */
export interface Setup {
  map: MapName;
  prover: Prover;
  shuffle: boolean;
  seed: number;
  rounds: number;
}

/** The engine's `Figures`. */
export interface ProofFigures {
  countries: number;
  borders: number;
  rounds: number;
  caught: number;
  cheat_percent: number;
  half_percent: number;
  needed: number;
  known: number;
}

/** A round on a recording: the border and the two colours on it. */
export type TapeRound = [border: number, first: number, second: number];

function checkRounds(rounds: number): void {
  if (!Number.isInteger(rounds) || rounds < 0 || rounds > MOST_ROUNDS)
    throw new Error(`0 to ${MOST_ROUNDS} whole rounds`);
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ map, prover, shuffle, seed, rounds }: Setup): void {
  if (!Object.keys(MAPS).includes(map)) throw new Error(`the maps are ${Object.keys(MAPS).join(", ")}`);
  if (!PROVERS.includes(prover)) throw new Error(`opposite sits one of ${PROVERS.join(", ")}`);
  if (prover === "cheats" && !shuffle) throw new Error("a cheat always swaps the colours");
  if (!Number.isInteger(seed) || seed < 0 || seed >= SEEDS) {
    throw new Error("the seed is a whole number from 0 to 2³² − 1");
  }
  checkRounds(rounds);
}

/** Mulberry32's draw for one thing in one round, from 0 on, in [0, 1). */
function draw({ seed }: Setup, turn: number, what: number): number {
  const state = (seed + Math.imul(4 * turn + what + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / SEEDS;
}

/** What was worked out once for a map is kept: every round asks for it again. */
const nets = new Map<MapName, [number, number][]>();
const colourings = new Map<string, readonly number[]>();

/** The pairs of neighbours, the countries counted from 0: those whose outlines share a side. */
export function borders(map: MapName): readonly [number, number][] {
  const net = nets.get(map) ?? netOf(map);
  nets.set(map, net);
  return net;
}

function netOf(map: MapName): [number, number][] {
  const owners = new Map<string, number[]>();
  MAPS[map].forEach((outline, country) => {
    const corners = outline.split(" ");
    corners.forEach((corner, k) => {
      const side = [corners.at(k - 1)!, corner].sort().join(" ");
      owners.set(side, [...(owners.get(side) ?? []), country]);
    });
  });
  return [...owners.values()]
    .filter((pair) => pair.length === 2)
    .map(([a, b]): [number, number] => [a, b])
    .sort((p, q) => p[0] - q[0] || p[1] - q[1]);
}

/** The first colouring in 1, 2, 3 found by trying country after country: right everywhere, or alike across the border `wrong` and
 *  right everywhere else. */
function colouring(map: MapName, wrong: number): readonly number[] {
  const kept = colourings.get(`${map} ${wrong}`);
  if (kept) return kept;
  const net = borders(map);
  const colours: number[] = [];
  const fits = (colour: number) =>
    net.every(([a, b], k) => b !== colours.length || (colours[a] === colour) === (k === wrong));
  const goOn = (): boolean => {
    if (colours.length === MAPS[map].length) return true;
    for (const colour of [1, 2, 3]) {
      if (!fits(colour)) continue;
      colours.push(colour);
      if (goOn()) return true;
      colours.pop();
    }
    return false;
  };
  goOn();
  colourings.set(`${map} ${wrong}`, colours);
  return colours;
}

/** What lies under the caps in a round, counted from 0: every country's colour, 1 to 3. */
export function covered(setup: Setup, turn: number): readonly number[] {
  const { map, prover, shuffle } = setup;
  const wrong = prover === "cheats" ? Math.floor(draw(setup, turn, DRAWN.wrong) * borders(map).length) : -1;
  const colours = colouring(map, wrong);
  if (!shuffle) return colours;
  const swap = SWAPS[Math.floor(draw(setup, turn, DRAWN.swap) * SWAPS.length)];
  return colours.map((colour) => swap[colour - 1]);
}

/** The two colours under the caps of one border. */
function pairOf(setup: Setup, turn: number, border: number): [number, number] {
  const [a, b] = borders(setup.map)[border];
  const under = covered(setup, turn);
  return [under[a], under[b]];
}

function alike(setup: Setup, turn: number, border: number): boolean {
  const [first, second] = pairOf(setup, turn, border);
  return first === second;
}

/** The round, counted from 1, in which two colours alike turn up; naught if none does. */
const caughtIn = (setup: Setup, asked: readonly number[]): number =>
  asked.findIndex((border, turn) => alike(setup, turn, border)) + 1;

/** The borders asked for so far and as many more, drawn at random; it ends when a cheat is caught, or after the most rounds. */
export function playOn(setup: Setup, asked: readonly number[], rounds: number): number[] {
  checkSetup(setup);
  checkRounds(rounds);
  const played = [...asked];
  let over = caughtIn(setup, asked) > 0;
  const end = Math.min(MOST_ROUNDS, asked.length + rounds);
  while (!over && played.length < end) {
    const turn = played.length;
    const border = Math.floor(draw(setup, turn, DRAWN.ask) * borders(setup.map).length);
    played.push(border);
    over = alike(setup, turn, border);
  }
  return played;
}

/** The visitor's notes: how often each country showed each of the three colours. */
export function seen(setup: Setup, asked: readonly number[]): number[][] {
  const notes = MAPS[setup.map].map(() => [0, 0, 0]);
  const net = borders(setup.map);
  asked.forEach((border, turn) => {
    pairOf(setup, turn, border).forEach((colour, side) => (notes[net[border][side]][colour - 1] += 1));
  });
  return notes;
}

/** A recording of a proof: each round's border and the two colours on it. */
export const realTape = (setup: Setup, rounds: number): TapeRound[] =>
  playOn(setup, [], rounds).map((border, turn): TapeRound => [border, ...pairOf(setup, turn, border)]);

/** The same made up by somebody who knows no colouring: any border, and any two different colours. */
export function inventedTape(setup: Setup, rounds: number): TapeRound[] {
  checkSetup(setup);
  checkRounds(rounds);
  const many = borders(setup.map).length;
  return Array.from({ length: rounds }, (_, turn): TapeRound => {
    const pick = Math.floor(draw(setup, turn, DRAWN.invent) * many * SWAPS.length);
    const [first, second] = SWAPS[pick % SWAPS.length];
    return [Math.floor(pick / SWAPS.length), first, second];
  });
}

/** The page's numbers after the borders asked for. */
export function figures(setup: Setup, asked: readonly number[]): ProofFigures {
  checkSetup(setup);
  const many = borders(setup.map).length;
  if (
    asked.length > MOST_ROUNDS ||
    !asked.every((border) => Number.isInteger(border) && border >= 0 && border < many)
  ) {
    throw new Error(`at most ${MOST_ROUNDS} rounds, each for one of the map's borders`);
  }
  const passes = 1 - 1 / many;
  return {
    countries: MAPS[setup.map].length,
    borders: many,
    rounds: asked.length,
    caught: caughtIn(setup, asked),
    cheat_percent: 100 * passes ** asked.length,
    half_percent: 100 * 0.5 ** asked.length,
    needed: Math.ceil(Math.log(ENOUGH_PERCENT / 100) / Math.log(passes)),
    known: setup.shuffle ? 0 : seen(setup, asked).filter((notes) => notes.some((count) => count > 0)).length,
  };
}
