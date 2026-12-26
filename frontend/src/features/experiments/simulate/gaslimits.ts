/**
 * When a gas will light, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/flammability_limits.py`: the measured limits of four gases, the exact mixture, the rule
 * for the limits, the litres in a room and what fresh air makes of them, held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the share and the drawing follows at once. Closed forms, no time loop. A change to the model is
 * made in Python first.
 */

export type GasName = "methane" | "propane" | "butane" | "hydrogen";

interface Gas {
  oxygen: number;
  lower_pct: number;
  upper_pct: number;
}

export const GASES: Readonly<Record<GasName, Gas>> = {
  methane: { oxygen: 2, lower_pct: 5, upper_pct: 15 },
  propane: { oxygen: 5, lower_pct: 2.1, upper_pct: 9.5 },
  butane: { oxygen: 6.5, lower_pct: 1.8, upper_pct: 8.4 },
  hydrogen: { oxygen: 0.5, lower_pct: 4, upper_pct: 75 },
};
const AIR_PER_OXYGEN = 4.773;
const LOWER_OF_EXACT = 0.55;
const UPPER_OF_ROOT = 4.8;
export const SMELL_PART = 5;
export const SHARE_PCT = [0.1, 90] as const;
export const ROOM_M3 = [10, 200] as const;

/** The names in the engine's order. */
export const NAMES = Object.keys(GASES) as GasName[];

/** The engine's `Setup`: the gas, its share of the room's air in percent by volume, the room in m³. */
export interface Setup {
  gas: GasName;
  share_pct: number;
  room_m3: number;
}

/** The engine's `LimitFigures`. */
export interface LimitFigures {
  verdict: "lean" | "burns" | "rich";
  oxygen_pct: number;
  burnable_pct: number;
  exact_pct: number;
  rule_lower_pct: number;
  rule_upper_pct: number;
  smell_pct: number;
  litres: number;
  lower_l: number;
  upper_l: number;
  smell_l: number;
  spot_l: number;
  airing: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && lo <= x && x <= hi;

function checkSetup(s: Setup): void {
  if (!Object.hasOwn(GASES, s.gas)) throw new Error("there is no such gas here");
  if (!within(s.share_pct, ...SHARE_PCT)) throw new Error("the gas is 0.1 to 90 percent of the air");
  if (!within(s.room_m3, ...ROOM_M3)) throw new Error("the room has 10 to 200 cubic metres");
}

/** The share at which gas and oxygen are both used up, percent by volume. */
export function exactPct(gas: GasName): number {
  return 100 / (1 + AIR_PER_OXYGEN * GASES[gas].oxygen);
}

/** Of a hundred parts of the mixture, the gas that finds its oxygen. */
export function burnablePct(gas: GasName, sharePct: number): number {
  return Math.min(sharePct, (100 - sharePct) / AIR_PER_OXYGEN / GASES[gas].oxygen);
}

/** The share after so many rooms full of fresh air, everything always mixed. */
export function airedPct(sharePct: number, rooms: number): number {
  if (!(rooms >= 0)) throw new Error("fresh air comes in, naught or more");
  return sharePct * Math.exp(-rooms);
}

function verdictOf(gas: Gas, sharePct: number): LimitFigures["verdict"] {
  if (sharePct < gas.lower_pct) return "lean";
  return sharePct <= gas.upper_pct ? "burns" : "rich";
}

export function figures(s: Setup): LimitFigures {
  checkSetup(s);
  const gas = GASES[s.gas];
  const exact = exactPct(s.gas);
  const perPct = 10 * s.room_m3;
  return {
    verdict: verdictOf(gas, s.share_pct),
    oxygen_pct: (100 - s.share_pct) / AIR_PER_OXYGEN,
    burnable_pct: burnablePct(s.gas, s.share_pct),
    exact_pct: exact,
    rule_lower_pct: LOWER_OF_EXACT * exact,
    rule_upper_pct: UPPER_OF_ROOT * Math.sqrt(exact),
    smell_pct: gas.lower_pct / SMELL_PART,
    litres: s.share_pct * perPct,
    lower_l: gas.lower_pct * perPct,
    upper_l: gas.upper_pct * perPct,
    smell_l: (gas.lower_pct / SMELL_PART) * perPct,
    spot_l: 100 / gas.lower_pct,
    airing: Math.max(0, Math.log(s.share_pct / gas.lower_pct)),
  };
}
