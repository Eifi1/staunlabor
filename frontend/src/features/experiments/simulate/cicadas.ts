/**
 * Why some cicadas come every 17 years, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/periodical_cicadas.py`: a swarm's cycle and a rival's, how often they fall on the
 * same year, and every cycle from 10 to 20 years against rivals of 2 to 9. Held to the engine by `simulate.test.ts`.
 *
 * Why here: the sheet of years follows the sliders. Whole numbers, no time loop. A change to the model is made in Python
 * first.
 */

export const CYCLES: readonly [number, number] = [10, 20];
export const RIVALS: readonly [number, number] = [2, 13];
const LINEUP_RIVALS: readonly [number, number] = [2, 9];

/** The engine's `Cicadas`: both cycles and the rival's first year. */
export interface Cicadas {
  cycle: number;
  rival: number;
  start: number;
}

/** The engine's `CicadasFigures`. */
export interface CicadasFigures {
  divisor: number;
  multiple: number;
  every: number;
  first_year: number | null;
  share_percent: number;
  worst_percent: number;
  average_percent: number;
}

/** The engine's `CycleLuck`. */
export interface CycleLuck {
  cycle: number;
  best_percent: number;
  average_percent: number;
  worst_percent: number;
}

/** The engine's `Cicadas.__post_init__`: the same bounds, the same refusals. */
function checkCicadas({ cycle, rival, start }: Cicadas): void {
  if (![cycle, rival, start].every(Number.isInteger)) throw new Error("cycles and start are whole years");
  if (!(CYCLES[0] <= cycle && cycle <= CYCLES[1])) {
    throw new Error(`the swarm's cycle is ${CYCLES[0]} to ${CYCLES[1]} years`);
  }
  if (!(RIVALS[0] <= rival && rival <= RIVALS[1])) {
    throw new Error(`the rival's cycle is ${RIVALS[0]} to ${RIVALS[1]} years`);
  }
  if (!(0 <= start && start < rival)) throw new Error("the rival starts within its own first cycle");
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** The greatest common divisor, after Euclid. */
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** The share of swarms the rival meets, %, for each year it may start in: counted over `rival` swarms. */
function byStart(cycle: number, rival: number): number[] {
  const met = new Array<number>(rival).fill(0);
  for (let swarm = 0; swarm < rival; swarm += 1) met[(swarm * cycle) % rival] += 1;
  return met.map((count) => (100 * count) / rival);
}

/** The first year both come, or none if they never meet. */
function firstYear({ cycle, rival, start }: Cicadas): number | null {
  for (let year = 0; year < cycle * rival; year += cycle) if (year % rival === start) return year;
  return null;
}

/** The page's numbers for one pair of cycles. */
export function figures(cicadas: Cicadas): CicadasFigures {
  checkCicadas(cicadas);
  const { cycle, rival, start } = cicadas;
  const shares = byStart(cycle, rival);
  const divisor = gcd(cycle, rival);
  return {
    divisor,
    multiple: (cycle * rival) / divisor,
    every: rival / divisor,
    first_year: firstYear(cicadas),
    share_percent: shares[start],
    worst_percent: Math.max(...shares),
    average_percent: sum(shares) / rival,
  };
}

/** Every cycle the page offers against all rivals of the line-up. */
export function lineup(): CycleLuck[] {
  const rivals = Array.from({ length: LINEUP_RIVALS[1] - LINEUP_RIVALS[0] + 1 }, (_, i) => LINEUP_RIVALS[0] + i);
  return Array.from({ length: CYCLES[1] - CYCLES[0] + 1 }, (_, i) => CYCLES[0] + i).map((cycle) => {
    const shares = rivals.map((rival) => byStart(cycle, rival));
    return {
      cycle,
      best_percent: sum(shares.map((one) => Math.min(...one))) / rivals.length,
      average_percent: sum(shares.map((one) => sum(one) / one.length)) / rivals.length,
      worst_percent: sum(shares.map((one) => Math.max(...one))) / rivals.length,
    };
  });
}
