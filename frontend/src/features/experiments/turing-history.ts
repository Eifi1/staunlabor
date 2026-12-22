/**
 * What the page keeps of a machine's way for its picture: the tape at some
 * two hundred of its steps, evenly apart. When there are too many, every other
 * one is dropped and from then on half as many are kept, so six steps and 47
 * million both fill the picture. Nothing here computes: the steps are the
 * port's (`simulate/turing.ts`).
 */

import { begin, go, STOP, HALF_TAPE, readCards, type Machine, type Walk } from "./simulate/turing";

const MOST_ROWS = 200;

/** The tape at one step: its squares from `from` on, and the head. */
export interface Row {
  from: number;
  cells: Uint8Array;
  at: number;
}

/** The machine where it is now, and its rows so far, one every `every` steps from the start. */
export interface Way {
  walk: Walk;
  rows: readonly Row[];
  every: number;
}

/** The squares the head has seen and those written on beforehand, which lie within them or near. */
export function rowOf(walk: Walk, ones: readonly number[]): Row {
  const from = Math.max(-HALF_TAPE, Math.min(walk.left, walk.at, ones[0] ?? 0));
  const to = Math.min(HALF_TAPE, Math.max(walk.right, walk.at, ones.at(-1) ?? 0));
  return { from, cells: walk.tape.slice(HALF_TAPE + from, HALF_TAPE + to + 1), at: walk.at };
}

export function setOut(machine: Machine): Way {
  const walk = begin(machine);
  return { walk, rows: [rowOf(walk, machine.ones)], every: 1 };
}

export const atRest = (walk: Walk): boolean => walk.card === STOP || walk.off;

/** `count` more steps, with a row kept wherever one is due. */
export function onward(machine: Machine, way: Way, count: number): Way {
  const cards = readCards(machine.code);
  let { walk, every } = way;
  const rows = [...way.rows];
  const last = walk.steps + count;
  while (walk.steps < last && !atRest(walk)) {
    const due = rows.length * every;
    walk = go(cards, walk, Math.min(last, due) - walk.steps);
    if (walk.steps !== due) continue;
    rows.push(rowOf(walk, machine.ones));
    if (rows.length > MOST_ROWS) {
      rows.splice(0, rows.length, ...rows.filter((_, i) => i % 2 === 0));
      every *= 2;
    }
  }
  return { walk, rows, every };
}
