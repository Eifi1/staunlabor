/**
 * The browser's port of the Enigma (`domain/experiments/enigma_machine.py`): the rotors' steps, the current's way, the count of the lamps, the
 * number of settings, and a guessed word laid along a message. Held to the engine by `simulate/cases/enigma.json` (`simulate.test.ts`).
 */

import type { EnigmaRequest } from "@/shared/types/experiments";

export const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const N = LETTERS.length;
export const WIRINGS: Readonly<Record<string, string>> = {
  "1": "EKMFLGDQVZNTOWYHXUSPAIBRCJ",
  "2": "AJDKSIRUXBLHWTMCQGZNPYFVOE",
  "3": "BDFHJLCPRTXVZNYEIWGAKMUSQO",
  "4": "ESOVPZJAYQUIRHXLNFTGKDCMWB",
  "5": "VZBRGITYUPSDNHLXAWMJQOFECK",
};
const TURNOVERS: Readonly<Record<string, string>> = { "1": "Q", "2": "E", "3": "V", "4": "J", "5": "Z" };
const REFLECTOR = "YRUHQSLDPXNGOKMIEBFZCWVJAT";
export const CABLES = ["AV", "BS", "CG", "DL", "FU", "HZ", "IN", "KM", "OW", "RX"] as const;
export const MOST_TEXT = 60;
export const MOST_CRIB = 25;
export const PRESSES = 1000;
const MESSAGE = "ANXVORPOSTENXNORDXMELDETXKEINEBESONDERENEREIGNISSEXWETTERUNVERAENDERT";
const TEXTBOOK = "OHJYPDOMQNJCOSGAWHLEIHYSOPJSMNU";

/** What lit up, letter by letter; the windows now; and the last letter's ten contacts from the key to the lamp. */
export interface Look {
  cipher: string;
  windows: string;
  path: string;
}

/** In how many ways the cables can be put in, and how many settings the machine has in all. */
export interface Keys {
  plugs: number;
  total: number;
}

/** The message; the letters that meet themselves at every place of the word; the places left, and how many a draw by lot would leave; where
 *  the word stands in truth (−1: nowhere, or not known). */
export interface Drag {
  message: string;
  clashes: number[];
  left: number;
  expected: number;
  truth: number;
}

function letters(text: string, most: number, name: string): void {
  if (text.length > most || /[^A-Z]/.test(text)) {
    throw new RangeError(`the ${name} has at most ${most} letters from A to Z`);
  }
}

function checked(setup: EnigmaRequest): EnigmaRequest {
  if (!/^[1-5]{3}$/.test(setup.rotors) || new Set(setup.rotors).size !== 3) {
    throw new RangeError("three different rotors from 1 to 5");
  }
  if (setup.start.length !== 3) throw new RangeError("the start has three letters");
  letters(setup.start, 3, "start");
  letters(setup.text, MOST_TEXT, "text");
  letters(setup.crib, MOST_CRIB, "word");
  if (setup.message !== "own" && setup.message !== "textbook") throw new RangeError("the message is own or textbook");
  if (!Number.isInteger(setup.place) || setup.place < 0) throw new RangeError("the place is a whole number from 0");
  return setup;
}

function checkedCables(cables: number): number {
  if (!Number.isInteger(cables) || cables < 0 || cables > CABLES.length) {
    throw new RangeError(`from 0 to ${CABLES.length} cables`);
  }
  return cables;
}

/** The windows after a key goes down, the middle rotor's double step included. */
function stepped(rotors: string, [left, middle, right]: readonly number[]): number[] {
  const middleTurns = LETTERS[middle] === TURNOVERS[rotors[1]];
  const rightTurns = LETTERS[right] === TURNOVERS[rotors[2]];
  return [(left + (middleTurns ? 1 : 0)) % N, (middle + (middleTurns || rightTurns ? 1 : 0)) % N, (right + 1) % N];
}

const forth = (rotor: string, shift: number, contact: number) =>
  (LETTERS.indexOf(WIRINGS[rotor][(contact + shift) % N]) - shift + N) % N;
const back = (rotor: string, shift: number, contact: number) =>
  (WIRINGS[rotor].indexOf(LETTERS[(contact + shift) % N]) - shift + N) % N;

/** The ten contacts the current passes, from the key to the lamp. */
function way(rotors: string, at: readonly number[], board: readonly number[], key: number): number[] {
  const passed = [key, board[key]];
  const last = () => passed[passed.length - 1];
  for (const wheel of [2, 1, 0]) passed.push(forth(rotors[wheel], at[wheel], last()));
  passed.push(LETTERS.indexOf(REFLECTOR[last()]));
  for (const wheel of [0, 1, 2]) passed.push(back(rotors[wheel], at[wheel], last()));
  passed.push(board[last()]);
  return passed;
}

function write(setup: EnigmaRequest, text: string): Look {
  const board = Array.from({ length: N }, (_, i) => i);
  for (const pair of CABLES.slice(0, checkedCables(setup.cables))) {
    const [one, other] = [...pair].map((letter) => LETTERS.indexOf(letter));
    board[one] = other;
    board[other] = one;
  }
  let at = [...setup.start].map((letter) => LETTERS.indexOf(letter));
  let cipher = "";
  let passed: number[] = [];
  for (const letter of text) {
    at = stepped(setup.rotors, at);
    passed = way(setup.rotors, at, board, LETTERS.indexOf(letter));
    cipher += LETTERS[passed[passed.length - 1]];
  }
  const spell = (contacts: readonly number[]) => contacts.map((i) => LETTERS[i]).join("");
  return { cipher, windows: spell(at), path: spell(passed) };
}

/** The machine after the text was typed. */
export function look(setup: EnigmaRequest): Look {
  return write(checked(setup), setup.text);
}

/** How often each lamp, A to Z, lights up while one letter is typed a thousand times from the start. */
export function tally(setup: EnigmaRequest, letter: string): number[] {
  if (!/^[A-Z]$/.test(letter)) throw new RangeError("one letter from A to Z");
  const counts = Array.from({ length: N }, () => 0);
  for (const lamp of write(checked(setup), letter.repeat(PRESSES)).cipher) counts[LETTERS.indexOf(lamp)] += 1;
  return counts;
}

/** The settings with so many cables, whichever pairs they join. */
export function keys(cables: number): Keys {
  let plugs = 1;
  // One cable after the other: two of the letters left, the order of the cables not counted. Whole all the way.
  for (let i = 0; i < checkedCables(cables); i += 1) plugs = (plugs * (((N - 2 * i) * (N - 2 * i - 1)) / 2)) / (i + 1);
  return { plugs, total: 60 * N ** 3 * plugs };
}

/** The guessed word laid at every place of the message; no place for an empty word. */
export function drag(setup: EnigmaRequest): Drag {
  const { crib: word } = checked(setup);
  const own = setup.message === "own";
  const message = own ? write(setup, MESSAGE).cipher : TEXTBOOK;
  const places = word ? message.length - word.length + 1 : 0;
  const clashes = Array.from({ length: places }, (_, k) => [...word].filter((c, i) => c === message[k + i]).length);
  return {
    message,
    clashes,
    left: clashes.filter((count) => count === 0).length,
    expected: places * ((N - 1) / N) ** word.length,
    truth: own && word ? MESSAGE.indexOf(word) : -1,
  };
}
