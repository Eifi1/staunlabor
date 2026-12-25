/**
 * The port of `backend/staunlabor/domain/experiments/picture_hanging.py`: a cord wound round nails as a word, what is left
 * of it when nails are pulled, and which pulls let the picture fall. The engine's docstring has the model and its
 * sources; `simulate.test.ts` holds this file to its cases.
 */

export const FEWEST_NAILS = 2;
export const MOST_NAILS = 4;
export const MOST_TURNS = 24;
const TABLE_NAILS = 8;
const NAMES = "abcdefgh";

export interface Hanging {
  nails: number;
  /** The cord's turns in order: small clockwise, capital counterclockwise. */
  word: string;
}

export interface HangingFigures {
  turns: number;
  net: number[];
  left: string;
  falls: boolean;
  felled: string[];
  any_one: boolean;
}

/** The names of the first `nails` nails, one letter each. */
export const namesOf = (nails: number): string => NAMES.slice(0, nails);

/** The same turn the other way round. */
export const opposite = (turn: string): string =>
  turn === turn.toLowerCase() ? turn.toUpperCase() : turn.toLowerCase();

function check({ nails, word }: Hanging): void {
  if (!(Number.isInteger(nails) && nails >= FEWEST_NAILS && nails <= MOST_NAILS)) throw new Error("two to four nails");
  if (word.length > MOST_TURNS) throw new Error("at most 24 turns");
  const turns = [...word];
  if (!turns.every((turn) => namesOf(nails).includes(turn.toLowerCase())))
    throw new Error("a turn goes round one of the nails");
  if (turns.some((turn, k) => k > 0 && turns[k - 1] === opposite(turn)))
    throw new Error("a turn wound straight back is no turn");
}

/** The pairs of turns that undo each other without the nails `pulled`, in an order in which each lies side by side when
 *  its time comes, and the places left. */
export function unravel(word: string, pulled: string): { pairs: [number, number][]; left: number[] } {
  const pairs: [number, number][] = [];
  const left: number[] = [];
  [...word].forEach((turn, place) => {
    if (pulled.includes(turn.toLowerCase())) return;
    const last = left.at(-1);
    if (last !== undefined && word[last] === opposite(turn)) {
      left.pop();
      pairs.push([last, place]);
    } else left.push(place);
  });
  return { pairs, left };
}

const back = (word: string) => [...word].reverse().map(opposite).join("");
const commutator = (one: string, other: string) => one + other + back(one) + back(other);

/** A hanging that falls when any one of the nails `names` goes, put together from its two halves'. */
export function byHalves(names: string): string {
  if (names.length === 1) return names;
  const half = Math.floor((names.length + 1) / 2);
  return commutator(byHalves(names.slice(0, half)), byHalves(names.slice(half)));
}

/** The same, put together by adding one nail after the other. */
function nailByNail(names: string): string {
  if (names.length === 1) return names;
  return commutator(nailByNail(names.slice(0, -1)), names.slice(-1));
}

/** Every choice of `size` of the letters `names`, in the alphabet's order. */
function choices(names: string, size: number): string[] {
  if (size === 0) return [""];
  return [...names].flatMap((name, k) => choices(names.slice(k + 1), size - 1).map((rest) => name + rest));
}

/** The page's numbers for one hanging without the nails `pulled`. */
export function figures(hanging: Hanging, pulled = ""): HangingFigures {
  check(hanging);
  const { nails, word } = hanging;
  const names = [...namesOf(nails)];
  if (![...pulled].every((name) => names.includes(name))) throw new Error("only a nail that is there can be pulled");
  const sets = names.flatMap((_, k) => choices(names.join(""), k + 1));
  const felled = sets.filter((some) => unravel(word, some).left.length === 0);
  const left = unravel(word, pulled)
    .left.map((place) => word[place])
    .join("");
  const count = (turn: string) => [...word].filter((other) => other === turn).length;
  return {
    turns: word.length,
    net: names.map((name) => count(name) - count(name.toUpperCase())),
    left,
    falls: left === "",
    felled,
    any_one: word !== "" && names.every((name) => felled.includes(name)),
  };
}

/** For two to eight nails: how many turns each of the two hangings has that fall from any one nail. */
export function table(): { nails: number; nail_by_nail: number; by_halves: number }[] {
  return Array.from({ length: TABLE_NAILS - FEWEST_NAILS + 1 }, (_, k) => {
    const names = namesOf(FEWEST_NAILS + k);
    return { nails: names.length, nail_by_nail: nailByNail(names).length, by_halves: byHalves(names).length };
  });
}
