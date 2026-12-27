/**
 * The browser port of the engine's switches (`domain/experiments/two_way_switching.py`): the wire
 * the battery is on after each switch, whether the lamp lights, the map of all positions and the
 * page's figures. Held to the engine by `simulate.test.ts`.
 *
 * Why here: the page answers every switch at once.
 */

export type Wiring = "stairs" | "series" | "parallel";

/** How the switches are wired, how many there are, and which are down: a binary number, the first switch its ones. */
export interface Setup {
  wiring: Wiring;
  count: number;
  down: number;
}

interface SwitchFigures {
  lit: boolean;
  /** Switches that are down, and switches that would change the lamp now. */
  down: number;
  working: number;
  /** All positions, those with light, and the share of all flips that change the lamp. */
  positions: number;
  lit_positions: number;
  works_share: number;
  contacts: number;
}

export const WIRINGS: readonly Wiring[] = ["stairs", "series", "parallel"];
/** The fewest and the most switches of the page. */
export const FEWEST = 2;
export const MOST = 6;
/** Contacts in a changeover switch (at either end), a crossover switch (in between) and a plain one. */
const CONTACTS_END = 2;
const CONTACTS_BETWEEN = 4;
const CONTACTS_PLAIN = 1;

function checked({ wiring, count, down }: Setup): void {
  if (!WIRINGS.includes(wiring)) throw new Error(`the wiring one of ${WIRINGS.join(", ")}`);
  if (!Number.isInteger(count) || count < FEWEST || count > MOST) throw new Error(`${FEWEST} to ${MOST} switches`);
  if (!Number.isInteger(down) || down < 0 || down >= 2 ** count) {
    throw new Error("no switch is down that is not there");
  }
}

export const isDown = ({ down }: Setup, k: number): boolean => ((down >> k) & 1) === 1;

/** Every switch of the setup, down or not. */
const levers = (setup: Setup) => Array.from({ length: setup.count }, (_, k) => isDown(setup, k));

/** The wire of the pair that the battery is on after each switch but the last: 0 the upper, 1 the lower. */
export function wires(setup: Setup): number[] {
  checked(setup);
  const on = [setup.down & 1];
  for (let k = 1; k < setup.count - 1; k++) on.push(isDown(setup, k) ? 1 - on[k - 1] : on[k - 1]);
  return on;
}

/** Whether the lamp's circuit is closed. */
export function lit(setup: Setup): boolean {
  checked(setup);
  if (setup.wiring === "series") return levers(setup).every(Boolean);
  if (setup.wiring === "parallel") return levers(setup).some(Boolean);
  const last = setup.count - 1;
  return wires(setup)[last - 1] === Number(isDown(setup, last));
}

/** The same with switch `k` (from 0) thrown. */
export function flipped(setup: Setup, k: number): Setup {
  if (!(k >= 0 && k < setup.count)) throw new Error("no such switch");
  return { ...setup, down: setup.down ^ (1 << k) };
}

/** How many switches would change the lamp if thrown now. */
function working(setup: Setup): number {
  const now = lit(setup);
  return levers(setup).filter((_, k) => lit(flipped(setup, k)) !== now).length;
}

function contacts({ wiring, count }: Setup): number {
  return wiring === "stairs" ? 2 * CONTACTS_END + CONTACTS_BETWEEN * (count - 2) : CONTACTS_PLAIN * count;
}

/** Gray's order: neighbours differ in one binary digit. */
const gray = (n: number) => n ^ (n >> 1);

/** Which switches are down in every field of the map: down the rows the first half of the switches, across the
 *  columns the others, neighbouring fields one switch apart. */
export function positionsOf(count: number): number[][] {
  const first = Math.floor(count / 2);
  return Array.from({ length: 2 ** first }, (_, r) =>
    Array.from({ length: 2 ** (count - first) }, (_, c) => gray(r) | (gray(c) << first)),
  );
}

/** The lamp in every field of the map. */
export function board(wiring: Wiring, count: number): boolean[][] {
  checked({ wiring, count, down: 0 });
  return positionsOf(count).map((row) => row.map((down) => lit({ wiring, count, down })));
}

/** The page's figures, counted over every position rather than taken from a formula. */
export function figures(setup: Setup): SwitchFigures {
  checked(setup);
  const every = Array.from({ length: 2 ** setup.count }, (_, down) => ({ ...setup, down }));
  return {
    lit: lit(setup),
    down: levers(setup).filter(Boolean).length,
    working: working(setup),
    positions: every.length,
    lit_positions: every.filter(lit).length,
    works_share: every.reduce((sum, position) => sum + working(position), 0) / (every.length * setup.count),
    contacts: contacts(setup),
  };
}
