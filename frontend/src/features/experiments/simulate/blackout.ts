/**
 * The grid that goes dark, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/grid_cascade.py` — how the
 * power spreads over the lines, what each may carry, the rounds of switching off after one line is gone, and the page's figures —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader cuts a line in the drawing and moves the sliders, and the whole cascade is worked out at once. A change to the
 * model is made in Python first.
 */

export type GridName = "country" | "ring";
export type Rule = "even" | "rule";

/** A place: its name, where the drawing has it (km from the left and from the top), and the power fed in there, MW. */
type Place = readonly [name: string, x: number, y: number, mw: number];
/** A line: from, to, its length in km. */
type Line = readonly [from: string, to: string, km: number];

export const NODES: Readonly<Record<GridName, readonly Place[]>> = {
  country: [
    ["A", 80, 40, 1400],
    ["B", 200, 30, 1500],
    ["C", 330, 50, 2200],
    ["D", 40, 130, -1100],
    ["E", 150, 125, -400],
    ["F", 270, 130, -500],
    ["G", 85, 220, -1500],
    ["H", 205, 225, -1100],
    ["I", 330, 215, -500],
  ],
  ring: [
    ["A", 185, 55, 2000],
    ["B", 185, 205, 2000],
    ["C", 50, 55, -1000],
    ["D", 320, 55, -1000],
    ["E", 320, 205, -1000],
    ["F", 50, 205, -1000],
  ],
};
export const LINES: Readonly<Record<GridName, readonly Line[]>> = {
  country: [
    ["B", "C", 132],
    ["A", "D", 98],
    ["A", "E", 110],
    ["B", "E", 107],
    ["B", "F", 122],
    ["C", "F", 100],
    ["D", "E", 110],
    ["D", "G", 101],
    ["E", "G", 115],
    ["E", "H", 114],
    ["F", "H", 115],
    ["F", "I", 104],
    ["G", "H", 120],
    ["H", "I", 125],
  ],
  ring: [
    ["A", "C", 100],
    ["A", "C", 100],
    ["A", "D", 100],
    ["A", "D", 100],
    ["D", "E", 100],
    ["B", "E", 100],
    ["B", "E", 100],
    ["B", "F", 100],
    ["B", "F", 100],
    ["F", "C", 100],
  ],
};
export const RULES: readonly Rule[] = ["even", "rule"];
export const USE: readonly [number, number] = [0.3, 1];
export const RESERVE: readonly [number, number] = [0, 3];
const LEAST_MW = 100;
const SLACK = 1e-9;

/** The engine's `Setup`. */
export interface Setup {
  grid: GridName;
  rule: Rule;
  use: number;
  reserve: number;
  /** The line that drops out, counted from 1; 0 for none. */
  cut: number;
  acts: boolean;
}

/** The engine's `Step`. */
export interface Step {
  up: readonly boolean[];
  flows: readonly number[];
  power: readonly number[];
  over: readonly number[];
}

/** The engine's `Figures`. */
export interface Figures {
  supplied: number;
  more: number;
  rounds: number;
  fullest: number;
  shed: number;
  built: number;
  pulling: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(s.grid in NODES)) throw new Error(`no such grid: ${s.grid}`);
  if (!RULES.includes(s.rule)) throw new Error(`no such rule: ${s.rule}`);
  if (!(s.use >= USE[0] && s.use <= USE[1])) throw new Error("the consumption is 30 to 100 percent of the full one");
  if (!(s.reserve >= RESERVE[0] && s.reserve <= RESERVE[1])) throw new Error("the reserve is naught to 300 percent");
  if (!(Number.isInteger(s.cut) && s.cut >= 0 && s.cut <= LINES[s.grid].length)) {
    throw new Error("the line that drops out is one of the grid's, or none");
  }
}

/** Each line's two places, by number, and its length. */
export function ends(grid: GridName): [number, number, number][] {
  const place = (name: string) => NODES[grid].findIndex((node) => node[0] === name);
  return LINES[grid].map(([a, b, km]) => [place(a), place(b), km]);
}

function parts(grid: GridName, up: readonly boolean[]): number[] {
  const first = NODES[grid].map((_, i) => i);
  const lines = ends(grid);
  for (let round = 0; round < first.length; round++) {
    lines.forEach(([a, b], k) => {
      if (up[k]) first[a] = first[b] = Math.min(first[a], first[b]);
    });
  }
  return first;
}

function balanced(power: readonly number[], part: readonly number[]): number[] {
  const fed = power.map(() => 0);
  const used = power.map(() => 0);
  power.forEach((p, i) => {
    if (p > 0) fed[part[i]] += p;
    else used[part[i]] -= p;
  });
  return power.map((p, i) => {
    const k = part[i];
    const least = Math.min(fed[k], used[k]);
    return least <= 0 ? 0 : (p * least) / (p > 0 ? fed[k] : used[k]);
  });
}

function flowsOf(grid: GridName, power: readonly number[], up: readonly boolean[], part: readonly number[]): number[] {
  const n = power.length;
  const lines = ends(grid);
  const rows = power.map((p) => [...power.map(() => 0), p]);
  lines.forEach(([a, b, km], k) => {
    if (!up[k]) return;
    rows[a][a] += 1 / km;
    rows[b][b] += 1 / km;
    rows[a][b] -= 1 / km;
    rows[b][a] -= 1 / km;
  });
  for (let i = 0; i < n; i++) {
    if (part[i] === i) {
      rows[i].fill(0);
      rows[i][i] = 1;
    }
  }
  for (let c = 0; c < n; c++) {
    for (let r = c + 1; r < n; r++) {
      const share = rows[r][c] / rows[c][c];
      if (share === 0) continue;
      for (let k = c; k <= n; k++) rows[r][k] -= share * rows[c][k];
    }
  }
  const angle = power.map(() => 0);
  for (let i = n - 1; i >= 0; i--) {
    let rest = rows[i][n];
    for (let k = i + 1; k < n; k++) rest -= rows[i][k] * angle[k];
    angle[i] = rest / rows[i][i];
  }
  return lines.map(([a, b, km], k) => (up[k] ? (angle[a] - angle[b]) / km : 0));
}

function without(grid: GridName, cut: number): number[] {
  const up = LINES[grid].map((_, k) => k + 1 !== cut);
  return flowsOf(
    grid,
    NODES[grid].map((node) => node[3]),
    up,
    parts(grid, up),
  );
}

export function limits(grid: GridName, rule: Rule, reserve: number): number[] {
  let whole = without(grid, 0).map(Math.abs);
  if (rule === "rule") {
    LINES[grid].forEach((_, cut) => {
      const flows = without(grid, cut + 1);
      whole = whole.map((w, k) => Math.max(w, Math.abs(flows[k])));
    });
  }
  return whole.map((w) => Math.max(LEAST_MW, w) * (1 + reserve));
}

function stepOf(grid: GridName, power: readonly number[], up: readonly boolean[], limit: readonly number[]): Step {
  const part = parts(grid, up);
  const now = balanced(power, part);
  const flows = flowsOf(grid, now, up, part);
  const over = flows.flatMap((f, k) => (Math.abs(f) > limit[k] * (1 + SLACK) ? [k] : []));
  return { up, flows, power: now, over };
}

const shedOf = (flows: readonly number[], limit: readonly number[]) =>
  Math.max(0, 1 - 1 / Math.max(1, ...flows.map((f, k) => Math.abs(f) / limit[k])));

export function run(s: Setup): Step[] {
  checkSetup(s);
  const limit = limits(s.grid, s.rule, s.reserve);
  const power = NODES[s.grid].map((node) => node[3] * s.use);
  const steps = [
    stepOf(
      s.grid,
      power,
      limit.map(() => true),
      limit,
    ),
  ];
  if (s.cut === 0) return steps;
  let up = limit.map((_, k) => k + 1 !== s.cut);
  let step = stepOf(s.grid, power, up, limit);
  if (s.acts && step.over.length > 0) {
    const keep = 1 - shedOf(step.flows, limit);
    step = stepOf(
      s.grid,
      power.map((p) => p * keep),
      up,
      limit,
    );
  }
  steps.push(step);
  while (step.over.length > 0) {
    const { over } = step;
    up = up.map((on, k) => on && !over.includes(k));
    step = stepOf(s.grid, step.power, up, limit);
    steps.push(step);
  }
  return steps;
}

/** What is used in the whole grid, MW. */
export const usedMw = (step: Step) => step.power.reduce((sum, p) => sum + Math.max(0, -p), 0);

function builtOf(grid: GridName, limit: readonly number[]): number {
  const flows = without(grid, 0);
  let have = 0;
  let need = 0;
  LINES[grid].forEach(([, , km], k) => {
    have += limit[k] * km;
    need += Math.abs(flows[k]) * km;
  });
  return have / need - 1;
}

function pullingOf(s: Setup, limit: readonly number[]): number {
  return limit.filter((_, cut) => without(s.grid, cut + 1).some((f, k) => Math.abs(f) * s.use > limit[k] * (1 + SLACK)))
    .length;
}

export function figures(s: Setup, steps: readonly Step[] = run(s)): Figures {
  const limit = limits(s.grid, s.rule, s.reserve);
  const first = steps[0];
  const last = steps[steps.length - 1];
  const after = without(s.grid, s.cut).map((f) => f * s.use);
  return {
    supplied: usedMw(last) / usedMw(first),
    more: last.up.filter((on) => !on).length - (s.cut ? 1 : 0),
    rounds: Math.max(0, steps.length - 2),
    fullest: Math.max(...first.flows.map((f, k) => Math.abs(f) / limit[k])),
    shed: shedOf(after, limit),
    built: builtOf(s.grid, limit),
    pulling: pullingOf(s, limit),
  };
}

export function byChance(grid: GridName, rule: Rule, reserve: number): [built: number, supplied: number] {
  const count = LINES[grid].length;
  let total = 0;
  for (let cut = 1; cut <= count; cut++) {
    const steps = run({ grid, rule, use: 1, reserve, cut, acts: false });
    total += usedMw(steps[steps.length - 1]) / usedMw(steps[0]);
  }
  return [builtOf(grid, limits(grid, rule, reserve)), total / count];
}
