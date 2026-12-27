/**
 * The bridge on slanting cables, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/cable_stayed.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the reader raises the pylon and every cable's pull changes at once. No time loop: the bridge stands still.
 * Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const ROAD_KN_M = 100.0;
const STRESS_KPA = 500_000.0;
const STEEL_KN_M3 = 80.0;
const TONNE_KN = 9.81;
/** Main spans over the pylons' height above the road, as such bridges are built. */
export const SPAN_TO_HEIGHT: readonly [number, number] = [3.4, 4.9];

type Ends = readonly [number, number];
const ARM_M: Ends = [10.0, 1_000.0];
const HEIGHT_M: Ends = [5.0, 1_000.0];
const CABLES: Ends = [1, 40];

/** The engine's `Setup`: the road to a side and the pylon above it, m; cables to a side, and how many hang already, from the pylon
 *  outwards; over how much of the pylon they are spread (0 the fan, 1 the harp). */
export interface Setup {
  arm_m: number;
  height_m: number;
  cables: number;
  built: number;
  spread: number;
}

/** The engine's `Stay`: where a cable holds the road and the pylon, m, its angle with the road, its pull and its push, kN. */
export interface Stay {
  along_m: number;
  up_m: number;
  angle_deg: number;
  pull_kn: number;
  push_kn: number;
}

/** The engine's `CablestayFigures`. */
interface CablestayFigures {
  piece_kn: number;
  deck_kn: number;
  pylon_kn: number;
  cables_kn_m: number;
  deck_kn_m: number;
  pylon_kn_m: number;
  steel_t: number;
}

/** What the engine's `Setup` refuses. */
function check(s: Setup): void {
  const rows: [string, number, Ends][] = [
    ["the road to a side, m,", s.arm_m, ARM_M],
    ["the pylon above the road, m,", s.height_m, HEIGHT_M],
    ["the cables to a side", s.cables, CABLES],
    ["the cables that hang", s.built, [1, s.cables]],
    ["the part of the pylon", s.spread, [0, 1]],
  ];
  for (const [name, value, [least, most]] of rows)
    if (!(value >= least && value <= most)) throw new Error(`${name} is ${least} to ${most}`);
  if (!Number.isInteger(s.cables) || !Number.isInteger(s.built)) throw new Error("cables are counted whole");
}

/** The cables of one side that hang already, from the pylon outwards. */
export function stays(s: Setup): Stay[] {
  check(s);
  const step = s.arm_m / s.cables;
  const piece = ROAD_KN_M * step;
  return Array.from({ length: s.built }, (_, k) => {
    const along = (k + 0.5) * step;
    const up = s.height_m * (1 - s.spread * (1 - along / s.arm_m));
    const push = (piece * along) / up;
    return {
      along_m: along,
      up_m: up,
      angle_deg: (Math.atan2(up, along) * 180) / Math.PI,
      pull_kn: Math.hypot(piece, push),
      push_kn: push,
    };
  });
}

const sum = (values: number[]) => values.reduce((total, one) => total + one, 0);

export function figures(s: Setup): CablestayFigures {
  const side = stays(s);
  const piece = (ROAD_KN_M * s.arm_m) / s.cables;
  const cables = 2 * sum(side.map((one) => one.pull_kn * Math.hypot(one.along_m, one.up_m)));
  return {
    piece_kn: piece,
    deck_kn: sum(side.map((one) => one.push_kn)),
    pylon_kn: 2 * piece * side.length,
    cables_kn_m: cables,
    deck_kn_m: 2 * sum(side.map((one) => one.push_kn * one.along_m)),
    pylon_kn_m: 2 * sum(side.map((one) => piece * one.up_m)),
    steel_t: (cables * STEEL_KN_M3) / STRESS_KPA / TONNE_KN,
  };
}
